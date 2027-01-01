import type { Row } from '../database.types';
import { dayIn, occurrences, plus, diff, type Rule } from '../dates';
export type Entry = { key: string; id: string; source: 'event' | 'task' | 'workout' | 'trip' | 'activity' | 'goal' | 'holiday' | 'prep'; title: string; day: string; time: string | null; endTime?: string | null; who: string | null; shared: boolean; done?: boolean; location?: string | null; kind: string };
export const KIND: Record<string, string> = { termin: 'Termin', geburtstag: 'Geburtstag', jahrestag: 'Jahrestag', meilenstein: 'Meilenstein', feiertag: 'Feiertag', meal_prep: 'Meal Prep', aufgabe: 'Aufgabe', training: 'Training', reise: 'Reise', buchung: 'Reisebuchung', ziel: 'Zielfrist' };
/** Ostersonntag nach Gauß/Butcher */
export function easter(y: number) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433), mo = Math.floor((h + l - 7 * m + 90) / 25), da = (h + l - 7 * m + 33 * mo + 19) % 32; return `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`; }
/** Gesetzliche Feiertage in Brandenburg (gemeinsame bundesweite plus Ostersonntag, Pfingstsonntag, Reformationstag) */
export const holidays = (y: number): [string, string][] => { const e = easter(y); return [[`${y}-01-01`, 'Neujahr'], [plus(e, -2), 'Karfreitag'], [e, 'Ostersonntag'], [plus(e, 1), 'Ostermontag'], [`${y}-05-01`, 'Tag der Arbeit'], [plus(e, 39), 'Christi Himmelfahrt'], [plus(e, 49), 'Pfingstsonntag'], [plus(e, 50), 'Pfingstmontag'], [`${y}-10-03`, 'Tag der Deutschen Einheit'], [`${y}-10-31`, 'Reformationstag'], [`${y}-12-25`, '1. Weihnachtstag'], [`${y}-12-26`, '2. Weihnachtstag']]; };
export function buildEntries(from: string, to: string, d: { events: Row<'calendar_events'>[]; rules: Map<string, Rule>; tasks?: Row<'tasks'>[]; workouts?: Row<'workout_sessions'>[]; trips?: Row<'trips'>[]; activities?: Row<'trip_activities'>[]; goals?: Row<'goals'>[]; holidays?: boolean }): Entry[] {
  const out: Entry[] = [], inR = (x: string | null): x is string => !!x && x >= from && x <= to;
  for (const e of d.events) {
    const len = e.end_date ? diff(e.end_date, e.start_date) : 0;
    for (const o of occurrences(e.start_date, e.recurring_rule_id ? d.rules.get(e.recurring_rule_id) : null, plus(from, -len), to)) for (let i = 0; i <= len; i++) { const day = plus(o, i); if (inR(day)) out.push({ key: `${e.id}:${day}`, id: e.id, source: 'event', title: e.cancelled ? `${e.title} (abgesagt)` : e.title, done: e.cancelled, day, time: i === 0 ? e.start_time : null, endTime: e.end_time, who: e.assignee_id, shared: e.visibility === 'shared', location: e.location, kind: e.kind }); }
  }
  for (const t of d.tasks ?? []) if (!t.archived_at && inR(t.due_date)) out.push({ key: t.id, id: t.id, source: 'task', title: t.title, day: t.due_date, time: t.due_time, who: t.assignee_id, shared: t.visibility === 'shared', done: t.status === 'erledigt', kind: 'aufgabe' });
  for (const w of d.workouts ?? []) { const day = dayIn(w.started_at); if (inR(day)) out.push({ key: w.id, id: w.id, source: 'workout', title: w.name, day, time: null, who: w.owner_id, shared: w.visibility === 'shared', done: !!w.finished_at, kind: 'training' }); }
  for (const t of d.trips ?? []) if (t.start_date && t.status !== 'traum') for (let day = t.start_date < from ? from : t.start_date; day <= (t.end_date ?? t.start_date) && day <= to; day = plus(day, 1)) out.push({ key: `${t.id}:${day}`, id: t.id, source: 'trip', title: t.title, day, time: null, who: null, shared: t.visibility === 'shared', kind: 'reise' });
  for (const a of d.activities ?? []) if (inR(a.day)) out.push({ key: a.id, id: a.trip_id, source: 'activity', title: a.title, day: a.day, time: a.time, who: null, shared: true, location: a.location, kind: 'buchung' });
  for (const g of d.goals ?? []) if (inR(g.target_date)) out.push({ key: g.id, id: g.id, source: 'goal', title: g.title, day: g.target_date, time: null, who: null, shared: g.visibility === 'shared', done: !!g.completed_at, kind: 'ziel' });
  if (d.holidays) for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) for (const [day, title] of holidays(y)) if (inR(day)) out.push({ key: `h:${day}`, id: day, source: 'holiday', title, day, time: null, who: null, shared: true, kind: 'feiertag' });
  return out.sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title, 'de'));
}
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** iCalendar-Export (RFC 5545) */
export function toIcs(events: Row<'calendar_events'>[], rules: Map<string, Rule>) {
  const c = (s: string) => s.replace(/-|:/g, ''), stamp = `${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`;
  const fold = (l: string) => l.match(/.{1,60}/gu)!.join('\r\n ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AMORA//Unser Leben//DE', 'CALSCALE:GREGORIAN', ...events.flatMap((e) => {
    const r = e.recurring_rule_id ? rules.get(e.recurring_rule_id) : null, end = e.end_date ?? e.start_date;
    return ['BEGIN:VEVENT', `UID:${e.id}@oura`, `DTSTAMP:${stamp}`, ...(e.start_time ? [`DTSTART;TZID=Europe/Berlin:${c(e.start_date)}T${c(e.start_time.slice(0, 5))}00`, ...(e.end_time ? [`DTEND;TZID=Europe/Berlin:${c(end)}T${c(e.end_time.slice(0, 5))}00`] : [])] : [`DTSTART;VALUE=DATE:${c(e.start_date)}`, `DTEND;VALUE=DATE:${c(plus(end, 1))}`]), `SUMMARY:${esc(e.title)}`, ...(e.location ? [`LOCATION:${esc(e.location)}`] : []), ...(e.notes ? [`DESCRIPTION:${esc(e.notes)}`] : []), ...(r ? [`RRULE:FREQ=${r.freq.toUpperCase()};INTERVAL=${r.interval_count}${r.until ? `;UNTIL=${c(r.until)}${e.start_time ? 'T225959Z' : ''}` : ''}`] : []), 'END:VEVENT'];
  }), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
