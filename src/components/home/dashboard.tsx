'use client';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, Eye, EyeOff, GripVertical, LayoutGrid, Maximize2, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Row } from '@/lib/database.types';
import { useMe } from '@/lib/data/me';
import { qc, useRows } from '@/lib/data/store';
import { supabase } from '@/lib/supabase/client';
import { relDay, today, fmtLong } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { KIND } from '@/lib/domain/calendar';
import { useEditor } from '../editors';
import { Button, Sheet } from '../ui';
import { YearStrip } from '../goals/home';
import { useDayFacts } from './facts';
import { Hero } from './hero';
import { WIDGETS, type Size } from './widgets';

type W = Pick<Row<'dashboard_widgets'>, 'kind' | 'position' | 'size' | 'hidden' | 'scope'>;
const span: Record<Size, string> = { s: 'col-span-2 md:col-span-3 lg:col-span-3', m: 'col-span-2 md:col-span-3 lg:col-span-4', l: 'col-span-2 md:col-span-6 lg:col-span-5' };
const nextSize = { s: 'm', m: 'l', l: 's' } as const, nextScope = { alle: 'gemeinsam', gemeinsam: 'privat', privat: 'alle' } as const, scopeName = { alle: 'Alles', gemeinsam: 'Gemeinsam', privat: 'Privat' };
export function Dashboard() {
  const saved = useRows('dashboard_widgets' as never).rows as unknown as Row<'dashboard_widgets'>[], { userId } = useMe(); const [edit, setEdit] = useState(false), [day, setDay] = useState(false);
  const list: W[] = WIDGETS.map((w, i) => { const s = saved.find((x) => x.kind === w.kind); return s ?? { kind: w.kind, position: i, size: w.size, hidden: !!w.off, scope: 'alle' as const }; }).sort((a, b) => a.position - b.position);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  async function save(next: W[]) {
    const rows = next.map((w, i) => ({ user_id: userId, kind: w.kind, position: i, size: w.size, hidden: w.hidden, scope: w.scope })); const old = qc.getQueryData(['dashboard_widgets']); qc.setQueryData(['dashboard_widgets'], rows);
    const { error } = await supabase().from('dashboard_widgets').upsert(rows); if (error) { qc.setQueryData(['dashboard_widgets'], old); toast.error('Die Anordnung wurde nicht gespeichert.'); }
  }
  const patch = (k: string, p: Partial<W>) => save(list.map((w) => (w.kind === k ? { ...w, ...p } : w)));
  const end = ({ active, over }: DragEndEvent) => { if (over && active.id !== over.id) save(arrayMove(list, list.findIndex((w) => w.kind === active.id), list.findIndex((w) => w.kind === over.id))); };
  const shown = edit ? list : list.filter((w) => !w.hidden);
  return <><Hero openDay={() => setDay(true)} />
    <div className="relative mx-auto -mt-12 max-w-[1240px] px-4 md:-mt-14 md:px-8">
      <YearStrip /><DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}><SortableContext items={shown.map((w) => w.kind)} strategy={rectSortingStrategy} disabled={!edit}>
        <div className="grid grid-flow-dense grid-cols-2 gap-3 md:grid-cols-6 md:gap-4 lg:grid-cols-12">{shown.map((w) => <Tile key={w.kind} w={w} edit={edit} patch={patch} />)}</div>
      </SortableContext></DndContext>
      <div className="mt-8 text-center"><Button variant={edit ? 'primary' : 'ghost'} onClick={() => setEdit(!edit)}>{edit ? <><Check size={17} />Fertig</> : <><LayoutGrid size={17} />Übersicht anpassen</>}</Button></div>
    </div><DaySheet open={day} setOpen={setDay} /></>;
}
function Tile({ w, edit, patch }: { w: W; edit: boolean; patch: (k: string, p: Partial<W>) => void }) {
  const d = WIDGETS.find((x) => x.kind === w.kind)!, s = useSortable({ id: w.kind, disabled: !edit });
  return <section ref={s.setNodeRef} aria-label={d.title} style={{ transform: CSS.Translate.toString(s.transform), transition: s.transition }} className={cn('card relative flex min-h-56 flex-col p-5 md:p-6', span[w.size], s.isDragging && 'z-20 opacity-90 shadow-pop', w.hidden && 'opacity-50')}>
    {d.render({ size: w.size, scope: w.scope })}
    {edit && <div className="absolute inset-0 z-10 flex flex-wrap content-center items-center justify-center gap-1.5 rounded-card bg-surface/85 p-3 backdrop-blur-[3px]"><p className="w-full text-center text-sm font-bold">{d.title}</p><Button size="iconSm" variant="soft" aria-label={`${d.title} verschieben`} className="touch-none" {...s.attributes} {...s.listeners}><GripVertical size={17} /></Button><Button size="iconSm" variant="soft" aria-label={`Größe ändern, jetzt ${{ s: 'klein', m: 'mittel', l: 'groß' }[w.size]}`} onClick={() => patch(w.kind, { size: nextSize[w.size] })}><Maximize2 size={15} /></Button><Button size="iconSm" variant="soft" aria-label={w.hidden ? `${d.title} einblenden` : `${d.title} ausblenden`} onClick={() => patch(w.kind, { hidden: !w.hidden })}>{w.hidden ? <Eye size={16} /> : <EyeOff size={16} />}</Button>{d.scoped && <Button size="sm" variant="soft" aria-label={`Zeigt ${scopeName[w.scope]}, umschalten`} onClick={() => patch(w.kind, { scope: nextScope[w.scope] })}><Users size={14} />{scopeName[w.scope]}</Button>}</div>}
  </section>;
}
function DaySheet({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const f = useDayFacts(), { colorOf, nameOf } = useMe(), edit = useEditor(); const list = f.todays;
  return <Sheet open={open} onOpenChange={setOpen} title="Unser Tag" description={fmtLong(today())}><p className="mb-5">{f.text}</p>{list.length ? <ol className="relative grid gap-1 border-l-2 border-line pl-5">{list.map((e) => <li key={e.key} className="relative py-2.5"><span className="absolute top-4.5 -left-[27px] size-3 rounded-full ring-4 ring-surface" style={{ background: `var(--${colorOf(e.who)})` }} /><p className={cn('font-semibold', e.done && 'text-muted line-through')}>{e.title}</p><p className="text-[13px] text-muted">{[e.time ? `${e.time.slice(0, 5)} Uhr` : 'Im Lauf des Tages', KIND[e.kind], nameOf(e.who), e.location].filter(Boolean).join(', ')}</p></li>)}</ol> : <p className="rounded-ctl bg-sunken p-5 text-muted">Keine Einträge für heute.</p>}{f.overdue.length > 0 && <p className="mt-4 text-sm text-muted">Noch offen: {f.overdue.slice(0, 4).map((t) => `${t.title} (${relDay(t.due_date!)})`).join(', ')}</p>}<Button className="mt-6 w-full" variant="soft" onClick={() => { setOpen(false); setTimeout(() => edit('event', { start_date: today() }), 150); }}>Termin für heute</Button></Sheet>;
}
