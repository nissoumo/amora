'use client';
import { Dialog } from 'radix-ui';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useMemo, useState } from 'react';
import { useRows } from '@/lib/data/store';
import { fmt } from '@/lib/dates';
import { NAV } from './shell';
type Hit = { key: string; title: string; kind: string; sub?: string; href: string };
export function GlobalSearch({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-night/45 backdrop-blur-[2px]" /><Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 top-[max(.75rem,env(safe-area-inset-top))] z-50 mx-auto max-w-xl overflow-hidden rounded-[24px] bg-surface shadow-pop outline-none md:top-[14vh]"><Dialog.Title className="sr-only">Suche</Dialog.Title>{open && <Inner close={() => setOpen(false)} />}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
function Inner({ close }: { close: () => void }) {
  const [raw, setRaw] = useState(''), [i, setI] = useState(0), q = useDeferredValue(raw).trim().toLowerCase(), router = useRouter();
  const tasks = useRows('tasks').rows, events = useRows('calendar_events').rows, recipes = useRows('recipes').rows, goals = useRows('goals').rows, wishes = useRows('wishes').rows, trips = useRows('trips').rows, media = useRows('media_items').rows, items = useRows('shopping_items').rows, pantry = useRows('pantry_items').rows, expenses = useRows('expenses').rows;
  const hits = useMemo<Hit[]>(() => {
    if (q.length < 2) return NAV.map(([href, title]) => ({ key: href, title, kind: 'Bereich', href }));
    const m = (...s: (string | null | undefined)[]) => s.some((x) => x?.toLowerCase().includes(q)); const h: Hit[] = NAV.filter(([, t]) => m(t)).map(([href, title]) => ({ key: href, title, kind: 'Bereich', href }));
    for (const x of tasks) if (m(x.title, x.description)) h.push({ key: x.id, title: x.title, kind: 'Aufgabe', sub: x.status === 'erledigt' ? 'Erledigt' : fmt(x.due_date), href: `/aufgaben?id=${x.id}` });
    for (const x of events) if (m(x.title, x.location, x.notes)) h.push({ key: x.id, title: x.title, kind: 'Termin', sub: fmt(x.start_date), href: `/kalender?tag=${x.start_date}` });
    for (const x of recipes) if (m(x.title, ...x.tags)) h.push({ key: x.id, title: x.title, kind: 'Rezept', href: `/rezepte/${x.id}` });
    for (const x of goals) if (m(x.title)) h.push({ key: x.id, title: x.title, kind: 'Ziel', href: `/ziele/${x.id}` });
    for (const x of wishes) if (m(x.title, x.description)) h.push({ key: x.id, title: x.title, kind: 'Wunsch', href: '/wuensche' });
    for (const x of trips) if (m(x.title, x.destination)) h.push({ key: x.id, title: x.title, kind: 'Reise', href: `/reisen/${x.id}` });
    for (const x of media) if (!x.removed_at && m(x.caption, x.description, x.place, ...x.tags)) h.push({ key: x.id, title: x.caption || x.name, kind: 'Erinnerung', sub: x.place ?? undefined, href: `/erinnerungen?suche=${encodeURIComponent(q)}` });
    for (const x of items) if (!x.cleared_at && m(x.name)) h.push({ key: x.id, title: x.name, kind: 'Einkauf', href: '/einkauf' });
    for (const x of pantry) if (m(x.name)) h.push({ key: x.id, title: x.name, kind: 'Vorrat', sub: x.location, href: '/vorrat' });
    for (const x of expenses) if (m(x.title)) h.push({ key: x.id, title: x.title, kind: 'Ausgabe', sub: fmt(x.spent_on), href: '/finanzen' });
    return h.slice(0, 40);
  }, [q, tasks, events, recipes, goals, wishes, trips, media, items, pantry, expenses]);
  const go = (h?: Hit) => { if (h) { close(); router.push(h.href); } };
  return <><div className="flex items-center gap-3 border-b border-line px-5"><Search size={18} className="text-muted" /><input autoFocus aria-label="Alles durchsuchen" placeholder="Aufgaben, Rezepte, Erinnerungen …" value={raw} onChange={(e) => { setRaw(e.target.value); setI(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(hits.length - 1, n + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(0, n - 1)); } if (e.key === 'Enter') go(hits[i]); }} className="h-15 flex-1 bg-transparent outline-none placeholder:text-muted" /></div>
    <ul className="max-h-[60dvh] overflow-y-auto p-2">{hits.map((h, n) => <li key={h.kind + h.key}><button type="button" onClick={() => go(h)} onMouseMove={() => setI(n)} className={`flex min-h-12 w-full items-center justify-between gap-4 rounded-xl px-3 text-left ${n === i ? 'bg-sunken' : ''}`}><span className="truncate font-medium">{h.title}</span><span className="shrink-0 text-[13px] text-muted">{[h.kind, h.sub].filter(Boolean).join(', ')}</span></button></li>)}{!hits.length && <li className="px-4 py-10 text-center text-sm text-muted">Nichts gefunden für „{raw}“.</li>}</ul></>;
}
