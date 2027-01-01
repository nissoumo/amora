'use client';
import { ArrowRight } from 'lucide-react';
import { useIsFetching } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useGoals, useYear } from '@/lib/data/goals';
import { useMe } from '@/lib/data/me';
import { db, useRows } from '@/lib/data/store';
import { dayIn, today } from '@/lib/dates';
import { dayMap, dayText, entriesFor, goalMetrics, goalsIn, outingText, pct } from '@/lib/domain/goals';
import { celebrate } from '../celebrate';
import { Ring, Skeleton } from '../ui';
import { useOutings } from './quick';
/** Immer sichtbar auf der Übersicht, führt zum vollständigen Dashboard */
export function YearStrip() {
  const year = +today().slice(0, 4), { data, loading, snaps } = useGoals(year), { userId } = useMe(), y = useYear(data, 'gemeinsam', snaps)?.now, o = useOutings().now, dehnen = data?.goals.find((g) => g.daily_cap != null && !g.archived_at && (!g.for_user || g.for_user === userId)); if (loading) return <Skeleton className="mb-3 h-28 md:mb-4" />;
  return <Link href={y ? '/ziele' : '/ziele/start'} className="card mb-3 flex items-center gap-5 p-4 transition-transform active:scale-[.99] md:mb-4 md:gap-8 md:p-6">{y ? <><Ring size={84} stroke={10} value={(y.progress ?? 0) / 100} color="var(--ok)" label="Jahresstand"><span className="num text-[15px] font-bold">{pct(y.progress)}</span></Ring><span className="min-w-0 flex-1"><span className="display block text-[27px] leading-tight md:text-[34px]">Unsere Ziele {year}</span><span className="num block text-sm text-muted">{y.counts.done} von {y.counts.total} abgeschlossen, noch {y.daysLeft} Tage</span></span><span className="hidden gap-8 text-sm lg:flex">{dehnen && data && <span><span className="block text-muted">Dehnen</span><strong>{dayText(dehnen, dayMap(dehnen, entriesFor(data, dehnen, userId)).get(today()))}</strong></span>}{o && <span><span className="block text-muted">Ausflüge</span><strong>{outingText(o)}</strong></span>}</span></> : <span className="flex-1"><span className="display block text-[27px] leading-tight md:text-[34px]">Unsere Ziele {year}</span><span className="text-sm text-muted">31 Vorschläge warten auf euch. Geht sie gemeinsam durch.</span></span>}<ArrowRight className="shrink-0 text-muted" /></Link>;
}
/** Erkennt erreichte Ziele, hält das Datum fest und feiert einmal. Eine Korrektur unter 100 % nimmt es zurück. */
export function GoalWatcher() {
  const { data } = useGoals(), { userId } = useMe(), ach = useRows('achievements'), busy = useRef(new Set<string>()), syncing = useIsFetching() > 0;
  useEffect(() => {
    if (!data || ach.loading || syncing) return; const t = setTimeout(() => { for (const g of new Map([...goalsIn(data, 'gemeinsam'), ...goalsIn(data, userId)].map((x) => [x.id, x])).values()) {
      if (g.kind === 'wochenlimit' || g.archived_at || (g.for_user && g.for_user !== userId)) continue; const own = g.per_person, m = goalMetrics(data, g, own || g.visibility === 'private' ? userId : 'gemeinsam', today()), a = ach.rows.find((x) => x.goal_id === g.id && (own ? x.subject === userId : !x.subject)), full = m.state === 'abgeschlossen', key = `${g.id}:${full}`; if (busy.current.has(key)) continue;
      if (full && !a) { busy.current.add(key); busy.current.delete(`${g.id}:false`); const last = [...data.entries.filter((e) => e.goal_id === g.id && (!own || e.user_id === userId)).map((e) => e.day), ...data.milestones.filter((x) => x.goal_id === g.id && x.done_at).map((x) => dayIn(x.done_at!))].sort().at(-1) ?? today(); const shared = g.visibility === 'shared' && (!own || data.participants.some((p) => p.goal_id === g.id && p.user_id === userId && p.share)); const id = db.insert('achievements', { goal_id: g.id, subject: own ? userId : null, title: g.title, achieved_on: last, visibility: shared ? 'shared' : 'private' }); if (!own && !g.completed_at) db.update('goals', g.id, { completed_at: new Date().toISOString() }); celebrate('Geschafft', g.title); setTimeout(() => toast('Möchtet ihr Worte oder ein Bild dazu festhalten?', { duration: 9000, action: { label: 'Gern', onClick: () => location.assign(`/ziele?ansicht=geschafft#${id}`) } }), 3900); }
      if (!full && a && !a.message && !a.photo_path && !a.media_id) { busy.current.add(key); busy.current.delete(`${g.id}:true`); db.removeNow('achievements', a.id); } if (!full && !own && g.completed_at && g.kind !== 'manuell' && g.kind !== 'vision') { busy.current.add(key); db.update('goals', g.id, { completed_at: null }); } } }, 600); return () => clearTimeout(t);
  }, [data, ach.rows, ach.loading, syncing, userId]); return null;
}
