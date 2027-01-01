import { addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, format, parseISO, startOfWeek } from 'date-fns';
import { de } from 'date-fns/locale';
export const TZ = 'Europe/Berlin';
/** Kalendertag in Berlin als YYYY-MM-DD */
export const dayIn = (d: Date | string) => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(typeof d === 'string' ? new Date(d) : d);
export const today = () => dayIn(new Date());
export const nowTime = (d = new Date()) => new Intl.DateTimeFormat('de-DE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(d);
export const iso = (d: Date) => format(d, 'yyyy-MM-dd');
export const plus = (day: string, n: number) => iso(addDays(parseISO(day), n));
export const diff = (a: string, b: string) => differenceInCalendarDays(parseISO(a), parseISO(b));
export const monday = (day = today()) => iso(startOfWeek(parseISO(day), { weekStartsOn: 1 }));
export const fmt = (day: string | null | undefined, f = 'dd.MM.yyyy') => (day ? format(parseISO(day), f, { locale: de }) : '');
export const fmtLong = (day: string) => fmt(day, 'EEEE, d. MMMM yyyy');
export const fmtStamp = (ts: string) => new Intl.DateTimeFormat('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
export const relDay = (day: string) => { const d = diff(day, today()); return d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d === -1 ? 'Gestern' : d > 1 && d < 7 ? fmt(day, 'EEEE') : fmt(day, diff(day, today()) > 300 || d < -300 ? 'dd.MM.yyyy' : 'd. MMMM'); };
/** Berliner Ortszeit → UTC-Zeitpunkt, sommerzeitsicher */
export function berlinToUtc(day: string, time: string) {
  const want = Date.parse(`${day}T${time.slice(0, 5)}:00Z`);
  const offset = (t: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(t).map((x) => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - t; };
  let t = want - offset(want); t = want - offset(t);
  return new Date(t);
}
export type Rule = { freq: 'daily' | 'weekly' | 'monthly' | 'yearly'; interval_count: number; until: string | null };
const step = { daily: addDays, weekly: addWeeks, monthly: addMonths, yearly: addYears };
/** Alle Vorkommen eines Startdatums im Zeitraum [from, to]. Monatsenden werden vom Ursprung aus gerechnet. */
export function occurrences(start: string, rule: Rule | null | undefined, from: string, to: string): string[] {
  if (!rule) return start >= from && start <= to ? [start] : [];
  const base = parseISO(start), out: string[] = [], per = { daily: 1, weekly: 7, monthly: 31, yearly: 366 }[rule.freq] * rule.interval_count;
  for (let i = Math.max(0, Math.floor(diff(from, start) / per) - 1); ; i++) {
    const d = iso(step[rule.freq](base, i * rule.interval_count));
    if (d > to || (rule.until && d > rule.until)) return out;
    if (d >= from) out.push(d);
  }
}
export const ruleText = (r: Rule) => { const n = r.interval_count; const [one, many] = { daily: ['Täglich', 'Tage'], weekly: ['Wöchentlich', 'Wochen'], monthly: ['Monatlich', 'Monate'], yearly: ['Jährlich', 'Jahre'] }[r.freq]; return n === 1 ? one : `Alle ${n} ${many}`; };
