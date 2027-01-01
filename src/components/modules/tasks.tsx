'use client';
import { closestCorners, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Archive, ArchiveRestore, CalendarDays, Columns3, GripVertical, List, MessageCircle, Pencil, Plus, Repeat, Search, Trash2 } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useMe } from '@/lib/data/me';
import { db, useRows } from '@/lib/data/store';
import { relDay, ruleText, today } from '@/lib/dates';
import { byDue, inView, TASK_CATEGORIES, TASK_VIEWS, type Task, type TaskView } from '@/lib/domain/tasks';
import { cn, groupBy, haptic } from '@/lib/utils';
import { useEditor } from '../editors';
import { useRules } from '../form';
import { Button, Chips, Empty, Input, Menu, PageHead, PrivateMark, Segmented, Select, States, Tag, Tick } from '../ui';

export function completeTask(t: Task, done = true) {
  db.update('tasks', t.id, done ? { status: 'erledigt', completed_at: new Date().toISOString() } : { status: 'offen', completed_at: null });
  if (done) toast(`„${t.title}“ erledigt`, { action: { label: 'Rückgängig', onClick: () => db.update('tasks', t.id, { status: t.status === 'erledigt' ? 'offen' : t.status, completed_at: null }) } });
}
export function TasksPage() {
  const q = useRows('tasks', { scoped: true }), subs = useRows('subtasks').rows, com = useRows('task_comments').rows, { userId } = useMe(), edit = useEditor(), sp = useSearchParams(), router = useRouter();
  const [view, setView] = useState<TaskView>('heute'), [mode, setMode] = useState<'liste' | 'kanban'>('liste'), [text, setText] = useState(''), [cat, setCat] = useState(''), [who, setWho] = useState('');
  const { people } = useMe(), id = sp.get('id');
  useEffect(() => { if (!id) return; const t = q.rows.find((x) => x.id === id); if (t) { edit('task', t); router.replace('/aufgaben'); } }, [id, q.rows, edit, router]);
  const match = (t: Task) => (!text || `${t.title} ${t.description ?? ''}`.toLowerCase().includes(text.toLowerCase())) && (!cat || t.category === cat) && (!who || (who === 'beide' ? !t.assignee_id : t.assignee_id === who));
  const list = q.rows.filter((t) => inView(t, view, userId) && match(t)).sort(view === 'erledigt' ? (a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '') : byDue);
  const counts = Object.fromEntries(TASK_VIEWS.map(([v]) => [v, q.rows.filter((t) => inView(t, v, userId)).length]));
  const groups = Object.entries(groupBy(list, (t) => (view === 'erledigt' ? (t.completed_at ? relDay(t.completed_at.slice(0, 10)) : 'Früher') : t.due_date ? (t.due_date < today() && view !== 'ueberfaellig' ? 'Überfällig' : relDay(t.due_date)) : 'Ohne Termin')));
  return <><PageHead title="Aufgaben" sub="Was zu tun ist, wer es übernimmt und was schon geschafft ist."><Segmented label="Darstellung" value={mode} onChange={setMode} options={[['liste', 'Liste'], ['kanban', 'Kanban']]} /><Button variant="soft" onClick={() => router.push('/kalender')}><CalendarDays size={17} />Kalender</Button><Button onClick={() => edit('task', { due_date: view === 'heute' ? today() : undefined })}><Plus size={17} />Aufgabe</Button></PageHead>
    {mode === 'liste' && <Chips label="Zeitraum" value={view} onChange={setView} options={TASK_VIEWS.map(([v, l]) => [v, l, v === 'erledigt' || v === 'archiv' ? undefined : counts[v]] as [TaskView, string, number?])} />}
    <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto]"><div className="relative col-span-2 sm:col-span-1"><Search size={17} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" /><Input className="pl-11" aria-label="Aufgaben durchsuchen" placeholder="Suchen" value={text} onChange={(e) => setText(e.target.value)} /></div><Select aria-label="Kategorie" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Alle Kategorien</option>{TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select><Select aria-label="Zuständig" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Alle Personen</option><option value="beide">Beide</option>{people.map((p) => <option key={p.id} value={p.id}>{p.first_name}</option>)}</Select></div>
    <States q={q}>{mode === 'kanban' ? <Kanban tasks={q.rows.filter((t) => !t.archived_at && match(t))} /> : list.length ? <div className="grid grid-cols-[minmax(0,1fr)] gap-6">{groups.map(([g, ts]) => <section key={g}><h2 className={cn('mb-2 px-1 text-sm font-bold', g === 'Überfällig' ? 'text-bad' : 'text-muted')}>{g}</h2><SortList tasks={ts} subs={subs} com={com} canSort={view !== 'erledigt' && view !== 'archiv'} /></section>)}</div> : <Empty title={view === 'heute' ? 'Heute ist frei' : 'Hier ist nichts offen'} text={text || cat || who ? 'Mit diesen Filtern gibt es keine Aufgabe.' : 'Schreibt auf, was ihr nicht im Kopf behalten wollt.'} action="Aufgabe erstellen" onAction={() => edit('task')} />}</States></>;
}
const useDrag = () => useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
type Extra = { subs: { task_id: string; done: boolean }[]; com: { task_id: string }[] };
function SortList({ tasks, canSort, ...x }: { tasks: Task[]; canSort: boolean } & Extra) {
  const end = ({ active, over }: DragEndEvent) => { if (!over || over.id === active.id) return; const n = arrayMove(tasks, tasks.findIndex((t) => t.id === active.id), tasks.findIndex((t) => t.id === over.id)); n.forEach((t, i) => t.position !== i + 1 && db.update('tasks', t.id, { position: i + 1 })); };
  return <DndContext id={tasks[0]?.id} sensors={useDrag()} collisionDetection={closestCorners} onDragEnd={end}><SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}><ul className="card divide-y divide-line overflow-hidden"><AnimatePresence initial={false}>{tasks.map((t) => <TaskRow key={t.id} t={t} canSort={canSort} {...x} />)}</AnimatePresence></ul></SortableContext></DndContext>;
}
function TaskRow({ t, canSort, subs, com }: { t: Task; canSort: boolean } & Extra) {
  const edit = useEditor(), { nameOf, colorOf } = useMe(), { map } = useRules(), s = useSortable({ id: t.id, disabled: !canSort }); const x = useMotionValue(0), bg = useTransform(x, [0, 90], ['var(--surface)', 'var(--sage)']);
  const mine = useMemo(() => subs.filter((y) => y.task_id === t.id), [subs, t.id]), n = com.filter((c) => c.task_id === t.id).length, done = t.status === 'erledigt', late = !done && t.due_date && t.due_date < today(), rule = t.recurring_rule_id ? map.get(t.recurring_rule_id) : null;
  return <li ref={s.setNodeRef} style={{ transform: CSS.Translate.toString(s.transform), transition: s.transition }} className={cn('relative', s.isDragging && 'z-10')}><motion.div exit={{ opacity: 0, height: 0 }} style={{ background: bg }} className="overflow-hidden">
    <motion.div drag="x" dragDirectionLock dragSnapToOrigin dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0, right: 0.5 }} style={{ x }} onDragEnd={(_, i) => { if (i.offset.x > 110 && !done) { haptic(15); completeTask(t); } }} className="flex min-h-16 touch-pan-y items-center gap-3 bg-surface px-4 py-2.5">
      <Tick checked={done} tone={`var(--${colorOf(t.assignee_id)})`} label={done ? `${t.title} wieder öffnen` : `${t.title} erledigen`} onChange={(v) => completeTask(t, v)} />
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => edit('task', t)}><span className={cn('flex items-center gap-2 font-semibold', done && 'text-muted line-through')}><span className="truncate">{t.title}</span><PrivateMark v={t.visibility} />{t.priority >= 2 && <Tag tone={t.priority === 3 ? 'rose-soft' : 'champagne-soft'}>{t.priority === 3 ? 'Dringend' : 'Hoch'}</Tag>}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted"><span>{t.category}</span>{t.due_date && <span className={late ? 'text-bad' : ''}>{relDay(t.due_date)}{t.due_time ? `, ${t.due_time.slice(0, 5)} Uhr` : ''}</span>}{rule && <span className="flex items-center gap-1"><Repeat size={12} />{ruleText(rule)}</span>}{mine.length > 0 && <span className="num">{mine.filter((y) => y.done).length}/{mine.length} Schritte</span>}{n > 0 && <span className="num flex items-center gap-1"><MessageCircle size={12} />{n}</span>}{done && t.completed_by && <span>erledigt von {nameOf(t.completed_by)}</span>}</span></button>
      <span className="hidden text-[13px] font-medium sm:block">{nameOf(t.assignee_id)}</span>
      <Menu label={`Aktionen für ${t.title}`} items={[{ label: 'Bearbeiten', icon: Pencil, onSelect: () => edit('task', t) }, t.archived_at ? { label: 'Wiederherstellen', icon: ArchiveRestore, onSelect: () => db.update('tasks', t.id, { archived_at: null }) } : { label: 'Archivieren', icon: Archive, onSelect: () => { db.update('tasks', t.id, { archived_at: new Date().toISOString() }); toast('Archiviert', { action: { label: 'Rückgängig', onClick: () => db.update('tasks', t.id, { archived_at: null }) } }); } }, { label: 'Löschen', icon: Trash2, danger: true, onSelect: () => db.remove('tasks', t.id, 'Aufgabe') }]} />
      {canSort && <button type="button" aria-label={`${t.title} verschieben`} className="-mr-2 hidden size-9 touch-none place-items-center text-muted md:grid" {...s.attributes} {...s.listeners}><GripVertical size={16} /></button>}
    </motion.div></motion.div></li>;
}
const COLS = [['offen', 'Offen', List], ['in_arbeit', 'In Arbeit', Columns3], ['erledigt', 'Erledigt', Archive]] as const;
function Kanban({ tasks }: { tasks: Task[] }) {
  const end = ({ active, over }: DragEndEvent) => { const t = tasks.find((x) => x.id === active.id), to = COLS.find(([c]) => c === over?.id)?.[0] ?? tasks.find((x) => x.id === over?.id)?.status; if (!t || !to || t.status === to) return; if (to === 'erledigt') completeTask(t); else db.update('tasks', t.id, { status: to, completed_at: null }); };
  return <DndContext sensors={useDrag()} collisionDetection={closestCorners} onDragEnd={end}><div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0">{COLS.map(([c, l]) => <Col key={c} id={c} label={l} tasks={tasks.filter((t) => t.status === c).sort(c === 'erledigt' ? (a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '') : byDue).slice(0, c === 'erledigt' ? 20 : 200)} />)}</div></DndContext>;
}
function Col({ id, label, tasks }: { id: string; label: string; tasks: Task[] }) { const d = useDroppable({ id }); return <section ref={d.setNodeRef} className={cn('min-h-80 w-[82vw] shrink-0 snap-center rounded-card bg-sunken p-3 transition-shadow md:w-auto', d.isOver && 'shadow-[inset_0_0_0_2px_var(--primary)]')}><h2 className="flex justify-between px-2 py-2 text-sm font-bold">{label}<span className="num text-muted">{tasks.length}</span></h2><SortableContext items={tasks.map((t) => t.id)}><div className="grid gap-2">{tasks.map((t) => <Card key={t.id} t={t} />)}</div></SortableContext></section>; }
function Card({ t }: { t: Task }) {
  const s = useSortable({ id: t.id }), edit = useEditor(), { nameOf, colorOf } = useMe();
  return <div ref={s.setNodeRef} style={{ transform: CSS.Translate.toString(s.transform), transition: s.transition }} className={cn('card flex items-start gap-2 rounded-[18px]! p-3.5', s.isDragging && 'z-10 shadow-pop')}><button type="button" className="min-w-0 flex-1 text-left" onClick={() => edit('task', t)}><span className={cn('block font-semibold', t.status === 'erledigt' && 'text-muted line-through')}>{t.title}</span><span className="mt-1.5 flex items-center gap-2 text-[13px] text-muted"><span className="size-2 rounded-full" style={{ background: `var(--${colorOf(t.assignee_id)})` }} />{nameOf(t.assignee_id)}{t.due_date && `, ${relDay(t.due_date)}`}</span></button><button type="button" aria-label={`${t.title} verschieben`} className="grid size-9 touch-none place-items-center text-muted" {...s.attributes} {...s.listeners}><GripVertical size={16} /></button></div>;
}
