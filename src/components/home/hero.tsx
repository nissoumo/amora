'use client';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, ImagePlus, Plus, Sun } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '@/lib/assets';
import { useMe } from '@/lib/data/me';
import { useHydrated, useRows } from '@/lib/data/store';
import { diff, fmt, fmtLong, nowTime, occurrences, plus, relDay, today } from '@/lib/dates';
import { api } from '@/lib/utils';
import { useEditor } from '../editors';
import { useRules } from '../form';
import { Landscape, phaseOf } from '../landscape';
import { Button } from '../ui';
import { useDayFacts } from './facts';

const icon = (c: number) => (c === 0 ? Sun : c <= 2 ? CloudSun : c === 3 ? Cloud : c <= 48 ? CloudFog : c >= 95 ? CloudLightning : (c >= 71 && c <= 77) || c === 85 || c === 86 ? CloudSnow : CloudRain);
const greet = (h: number) => (h >= 5 && h < 11 ? 'Guten Morgen' : h >= 11 && h < 18 ? 'Hallo' : 'Guten Abend');
export function Hero({ openDay }: { openDay: () => void }) {
  const { names } = useMe(), edit = useEditor(), reduce = useReducedMotion(), { map } = useRules(), { text } = useDayFacts();
  const photos = useRows('hero_photos').rows, media = useRows('media_items').rows, events = useRows('calendar_events').rows; const [i, setI] = useState(0), [hour, setHour] = useState<number | null>(null);
  useEffect(() => { const f = () => setHour(+nowTime().slice(0, 2)); f(); const t = setInterval(f, 60_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (photos.length < 2 || reduce) return; const t = setInterval(() => setI((n) => n + 1), 14_000); return () => clearInterval(t); }, [photos.length, reduce]);
  const shots = photos.filter((p) => p.storage_path || media.some((m) => m.id === p.media_id)); const p = shots.length ? shots[i % shots.length] : null; const day = today();
  const ready = useHydrated(), weather = useQuery({ queryKey: ['weather'], queryFn: () => api<{ weather: { temp: number; code: number; city: string } | null }>('/api/weather'), staleTime: 1_800_000, retry: false, enabled: ready }).data?.weather, w = ready ? weather : null;
  const count = useMemo(() => events.filter((e) => e.countdown).map((e) => ({ e, d: occurrences(e.start_date, e.recurring_rule_id ? map.get(e.recurring_rule_id) : null, day, plus(day, 3650))[0] })).filter((x) => x.d).sort((a, b) => a.d.localeCompare(b.d))[0], [events, map, day]);
  const W = w ? icon(w.code) : null, phase = phaseOf(hour ?? 8);
  return (
    <section aria-label="Begrüßung" className="relative isolate flex h-[clamp(600px,78svh,760px)] flex-col justify-end overflow-hidden bg-forest text-white">
      <AnimatePresence initial={false}>{p ? <motion.img key={p.id} src={p.storage_path ? assetUrl(p.storage_path) : `/api/media/${p.media_id}?size=hero`} alt="Ein Foto von euch beiden" initial={{ opacity: 0, scale: reduce ? 1 : 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease: 'easeOut' }} className="absolute inset-0 -z-20 size-full object-cover" style={{ objectPosition: `${p.focal_x}% ${p.focal_y}%` }} /> : <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 -z-20"><Landscape phase={phase} className="size-full" /></motion.div>}</AnimatePresence>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#0d1f1bd9_0%,#0d1f1b99_34%,#0d1f1b26_66%,#0d1f1b33_100%)]" />
      <div className="mx-auto w-full max-w-[1240px] px-5 pb-24 md:px-8 md:pb-28">
        <motion.div initial="a" animate="b" variants={{ b: { transition: { staggerChildren: 0.08 } } }}>
          {[<p key="d" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-white/90 md:text-base"><span suppressHydrationWarning>{fmtLong(day)}</span>{w && W && <span className="flex items-center gap-1.5"><W size={17} />{w.temp}° in {w.city}</span>}</p>,
            <h1 key="h" className="display mt-3 text-[clamp(50px,9.2vw,112px)]">{hour == null ? 'Hallo' : greet(hour)},<br />{names}.</h1>,
            <p key="t" className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/95 md:text-lg">{text}</p>,
            <div key="a" className="mt-6 flex flex-wrap items-center gap-2"><Button variant="light" size="lg" className="max-md:h-11 max-md:px-5 max-md:text-sm" onClick={openDay}>Unser Tag</Button><Button variant="glass" size="lg" className="max-md:h-11 max-md:px-5 max-md:text-sm" onClick={() => edit('task', { due_date: day })}><Plus size={18} />Aufgabe hinzufügen</Button><Link href="/kalender?ansicht=woche" className="inline-flex h-11 items-center rounded-full bg-white/16 px-5 text-sm md:h-13 md:px-7 md:text-base font-semibold backdrop-blur-md hover:bg-white/25">Woche planen</Link></div>,
          ].map((c) => <motion.div key={c.key} variants={{ a: { opacity: 0, y: 18 }, b: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } } }}>{c}</motion.div>)}
        </motion.div>
      </div>
      {count ? <Link href={`/kalender?tag=${count.d}`} className="absolute top-20 right-5 text-right md:top-24 md:right-8"><span className="display num block text-[64px] md:text-[92px]">{diff(count.d, day)}</span><span className="block text-sm font-medium text-white/90">{diff(count.d, day) === 0 ? 'Heute ist es so weit' : diff(count.d, day) === 1 ? 'Tag bis' : 'Tage bis'}</span><span className="block font-semibold">{count.e.title}</span><span className="block text-sm text-white/90">{fmt(count.d, 'd. MMMM yyyy')}</span></Link> : null}
      {!p && <Link href="/einstellungen#titelbild" className="absolute top-[max(.75rem,env(safe-area-inset-top))] left-4 flex h-11 items-center gap-2 rounded-full bg-night/25 px-4 text-sm font-semibold backdrop-blur-md md:top-5 md:left-8"><ImagePlus size={17} />Euer Foto wählen</Link>}
    </section>
  );
}
export const nextLabel = relDay;
