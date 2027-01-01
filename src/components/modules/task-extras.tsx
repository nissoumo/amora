'use client';
import { FileText, Paperclip, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { assetUrl, uploadAsset } from '@/lib/assets';
import { useMe } from '@/lib/data/me';
import { db, useRows } from '@/lib/data/store';
import { fmtStamp } from '@/lib/dates';
import { errorText } from '@/lib/utils';
import { Avatar, Button, Input, Tick } from '../ui';

export function TaskExtras({ id }: { id: string }) {
  const subs = useRows('subtasks').rows.filter((s) => s.task_id === id).sort((a, b) => a.position - b.position), com = useRows('task_comments').rows.filter((c) => c.task_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const { people, userId, nameOf } = useMe(); const [s, setS] = useState(''), [c, setC] = useState('');
  const addSub = () => { if (!s.trim()) return; db.insert('subtasks', { task_id: id, title: s.trim(), position: (subs.at(-1)?.position ?? 0) + 1, done: false }); setS(''); };
  const addCom = () => { if (!c.trim()) return; db.insert('task_comments', { task_id: id, body: c.trim(), author_id: userId }); setC(''); };
  const enter = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); f(); } };
  return <div className="grid gap-6 border-t border-line pt-5">
    <div><h3 className="mb-2 text-[13px] font-semibold">Teilaufgaben</h3>{subs.map((x) => <div key={x.id} className="flex min-h-11 items-center gap-3"><Tick size={20} checked={x.done} label={x.title} onChange={(done) => db.update('subtasks', x.id, { done })} /><span className={x.done ? 'flex-1 text-muted line-through' : 'flex-1'}>{x.title}</span><Button variant="ghost" size="iconSm" aria-label={`${x.title} entfernen`} onClick={() => db.removeNow('subtasks', x.id)}><X size={15} /></Button></div>)}
      <div className="mt-1 flex gap-2"><Input aria-label="Neue Teilaufgabe" placeholder="Schritt hinzufügen" value={s} onChange={(e) => setS(e.target.value)} onKeyDown={enter(addSub)} /><Button variant="soft" onClick={addSub}>Hinzufügen</Button></div></div>
    <Attachments entity="task" id={id} />
    <div><h3 className="mb-2 text-[13px] font-semibold">Kommentare</h3>{com.map((x) => { const p = people.find((q) => q.id === x.author_id); return <div key={x.id} className="mb-3 flex gap-3">{p && <Avatar p={p} size={28} />}<div><p className="text-[13px] text-muted">{nameOf(x.author_id)}, {fmtStamp(x.created_at)}</p><p className="whitespace-pre-wrap">{x.body}</p></div></div>; })}
      <div className="flex gap-2"><Input aria-label="Kommentar schreiben" placeholder="Kommentar schreiben" value={c} onChange={(e) => setC(e.target.value)} onKeyDown={enter(addCom)} /><Button variant="soft" onClick={addCom}>Senden</Button></div></div>
  </div>;
}
export function Attachments({ entity, id }: { entity: 'task' | 'event' | 'trip' | 'goal'; id: string }) {
  const rows = useRows('attachments').rows.filter((a) => a.entity === entity && a.entity_id === id), { household, userId } = useMe(); const [busy, setBusy] = useState(false);
  const parents = useRows(entity === 'task' ? 'tasks' : entity === 'event' ? 'calendar_events' : entity === 'goal' ? 'goals' : 'trips').rows; const visibility = parents.find((p) => p.id === id)?.visibility ?? 'private';
  return <div><h3 className="mb-2 text-[13px] font-semibold">{entity === 'trip' ? 'Reisedokumente' : 'Anhänge'}</h3>{rows.map((a) => <div key={a.id} className="flex min-h-11 items-center gap-3"><FileText size={17} className="text-muted" /><a className="flex-1 truncate underline-offset-4 hover:underline" href={assetUrl(a.path)} target="_blank" rel="noreferrer">{a.name}</a><Button variant="ghost" size="iconSm" aria-label={`${a.name} entfernen`} onClick={() => db.remove('attachments', a.id, 'Anhang')}><X size={15} /></Button></div>)}
    <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-sunken px-5 text-sm font-semibold focus-within:outline-2 focus-within:outline-primary"><Paperclip size={16} />{busy ? 'Wird hochgeladen …' : 'Bild oder PDF anhängen'}<input type="file" accept="image/*,application/pdf" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setBusy(true); try { const path = await uploadAsset(f, household.id, userId, visibility); db.insert('attachments', { entity, entity_id: id, name: f.name, path, mime: f.type, size: f.size, visibility }); } catch (x) { toast.error('Der Anhang wurde nicht hochgeladen.', { description: errorText(x) }); } setBusy(false); }} /></label></div>;
}
