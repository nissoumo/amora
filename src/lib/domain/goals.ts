/**
 * Zentrale Berechnung aller Zielfortschritte. Rein und reproduzierbar: gleiche Daten und gleicher Stichtag ergeben immer dieselben Zahlen.
 * App, Rückblicke, PDF und Assistent benutzen ausschließlich diese Datei; eine KI rechnet hier nie mit.
 */
import type { Row } from '../database.types';
import { dayIn, diff, monday, plus } from '../dates';
export type Goal = Row<'goals'>; export type Entry = Row<'goal_progress_entries'>;
export type GoalData = { period: Row<'goal_periods'>; categories: Row<'goal_categories'>[]; goals: Goal[]; targets: Row<'goal_targets'>[]; milestones: Row<'goal_milestones'>[]; entries: Entry[]; participants: Row<'goal_participants'>[]; pauses: Row<'goal_pauses'>[]; targetHistory: Row<'goal_target_history'>[]; weightHistory: Row<'goal_weight_history'>[]; outings: Row<'outings'>[]; members: string[] };
/** 'gemeinsam' oder die Kennung einer Person */
export type View = string; export type State = 'offen' | 'aktiv' | 'abgeschlossen' | 'pausiert' | 'archiviert' | 'limit';
export type Metrics = {
  goal: Goal; progress: number | null; done: number; total: number | null; start: number; unit: string | null; remaining: number | null; extra: number;
  /** Soll in Einheiten und in Prozent bis zum Stichtag */ expectedUnits: number | null; expected: number | null; adherence: number | null;
  state: State; counted: boolean; exclusion: string | null; problem: string | null; weight: number; eligible: number; formula: string; people: { id: string; done: number; total: number | null; progress: number | null }[];
};
export type DayInfo = { raw: number; credited: number; complete: boolean };
const clamp = (n: number) => Math.min(100, Math.max(0, n)), r6 = (n: number) => Math.round(n * 1e6) / 1e6, sum = (a: number[]) => r6(a.reduce((x, y) => x + y, 0)), max = (a: string, b: string) => (a > b ? a : b), min = (a: string, b: string) => (a < b ? a : b);
export const periodBounds = (year: number) => ({ from: `${year}-01-01`, to: `${year}-12-31` }), daysBetween = (a: string, b: string) => (b < a ? 0 : diff(b, a) + 1);
/** Deutsche Prozentangabe mit höchstens einer Nachkommastelle, ohne auf 100 aufzurunden */
export const pct = (n: number | null | undefined) => { if (n == null) return 'offen'; const v = n < 100 && n > 99.9 ? 99.9 : Math.round(n * 10) / 10; return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(v)} %`; };

/** Stand zum Stichtag: Der älteste Verlaufseintrag nach dem Stichtag enthält den damals gültigen Wert. */
function targetAt(d: GoalData, g: Goal, day: string) { const t = d.targets.find((x) => x.goal_id === g.id), h = d.targetHistory.filter((x) => x.goal_id === g.id && dayIn(x.created_at) > day).sort((a, b) => a.created_at.localeCompare(b.created_at))[0], v = h ?? t; return { start: v?.starting_value ?? 0, target: v?.target_value ?? null, unit: v?.unit ?? null }; }
const weightAt = (d: GoalData, k: 'goal_id' | 'category_id', id: string, now: number, day: string) => d.weightHistory.filter((x) => x[k] === id && dayIn(x.created_at) > day).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]?.weight ?? now;
const isPaused = (d: GoalData, g: Goal, day: string) => d.pauses.some((p) => p.goal_id === g.id && p.from_day <= day && (!p.to_day || p.to_day >= day));
/** Aktive Tage im Zeitraum, ohne Pausen */
function activeDays(d: GoalData, g: Goal, from: string, to: string) { const ps = d.pauses.filter((p) => p.goal_id === g.id); let n = daysBetween(from, to); if (!ps.length) return n; n = 0; for (let x = from; x <= to; x = plus(x, 1)) if (!ps.some((p) => p.from_day <= x && (!p.to_day || p.to_day >= x))) n++; return n; }
export function goalRange(d: GoalData, g: Goal) { const b = periodBounds(d.period.year); return { from: max(g.start_date ?? b.from, b.from), to: min(g.target_date ?? b.to, b.to) }; }

/** Tageswerte: kurze Einheiten zählen zusammen, angerechnet wird höchstens die Tagesobergrenze, ein Tag zählt einmal. */
export function dayMap(g: Goal, entries: Entry[]): Map<string, DayInfo> { const raw = new Map<string, number>(); for (const e of entries) raw.set(e.day, r6((raw.get(e.day) ?? 0) + e.amount)); return new Map([...raw].map(([k, v]) => [k, { raw: v, credited: Math.max(0, g.daily_cap ? Math.min(g.daily_cap, v) : v), complete: v >= (g.daily_min ?? 1) && v > 0 }])); }
/** Geplante Vorkommen bis einschließlich `to`. Wochen sind am Sonntag fällig, Monate am Monatsletzten; der Zielzeitraum schneidet ab. */
function dueSlots(g: Goal, from: string, to: string, paused: (x: string) => boolean): string[] {
  const out: string[] = []; if (g.freq === 'woechentlich') for (let x = plus(monday(from), 6); x <= to; x = plus(x, 7)) { if (!paused(x)) for (let i = 0; i < g.per_freq; i++) out.push(x); }
  if (g.freq === 'monatlich') for (let y = +from.slice(0, 4), m = +from.slice(5, 7); ; m++) { if (m > 12) { m = 1; y++; } const last = plus(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, -1); if (last > to) break; if (!paused(last)) for (let i = 0; i < g.per_freq; i++) out.push(last); } return out;
}
type Part = { done: number; total: number | null; expected: number | null; progress: number | null; raw: number; eligible: number };
/** Zähler einer Person oder des gemeinsamen Topfs */
function measure(d: GoalData, g: Goal, entries: Entry[], day: string, today: string): Part {
  const { from, to } = goalRange(d, g), t = targetAt(d, g, day), until = min(day, to), es = entries.filter((e) => e.day <= day && e.day >= from && e.day <= to), open = day >= today, linear = (() => { const all = activeDays(d, g, from, to); return all && day >= from ? activeDays(d, g, from, until) / all : 0; })();
  if (g.kind === 'gewohnheit' && g.freq === 'taeglich') {
    const m = dayMap(g, es), ok = [...m].filter(([x, v]) => v.complete && !isPaused(d, g, x)).map(([x]) => x), total = activeDays(d, g, from, to);
    let exp = day < from ? 0 : activeDays(d, g, from, until); if (open && until === day && exp > 0 && !isPaused(d, g, day) && !m.get(day)?.complete) exp--; // der laufende Tag ist nie versäumt
    return { done: ok.length, raw: ok.length, total, expected: exp, progress: total ? clamp((ok.length / total) * 100) : null, eligible: total };
  }
  if (g.kind === 'gewohnheit') {
    const weekOnce = d.targets.find((x) => x.goal_id === g.id)?.unit === 'Wochen', slot = (x: string) => (g.freq === 'monatlich' ? x.slice(0, 7) : monday(x)), done = weekOnce ? new Set(es.filter((e) => e.amount > 0).map((e) => slot(e.day))).size : sum(es.map((e) => e.amount));
    const paused = (x: string) => isPaused(d, g, x), all = dueSlots(g, from, to, paused), target = t.target ?? all.length, closed = all.filter((x) => (open ? x < day : x <= day)).length, cur = slot(day), here = weekOnce ? Number(es.some((e) => slot(e.day) === cur && e.amount > 0)) : sum(es.filter((e) => slot(e.day) === cur).map((e) => e.amount));
    // laufende Woche/Monat: nur anrechnen, was schon geschafft ist; offen gilt nicht als versäumt
    const dueNow = all.some((x) => slot(x) === cur && (open ? x >= day : x > day)) ? Math.min(here, g.per_freq) : 0, scale = all.length ? target / all.length : 0;
    return { done, raw: done, total: target, expected: all.length ? r6(Math.min(target, (closed + dueNow) * scale)) : null, progress: target > 0 ? clamp((done / target) * 100) : null, eligible: all.length };
  }
  if (g.kind === 'menge' || g.kind === 'finanziell' || (g.kind === 'vision' && t.target != null)) {
    const cur = r6(t.start + sum(es.map((e) => e.amount))), span = t.target == null ? 0 : t.target - t.start; // span < 0: Wert soll sinken
    return { done: cur, raw: cur, total: t.target, expected: t.target == null || !span ? null : r6(t.start + span * linear), progress: t.target == null || !span ? null : clamp(((cur - t.start) / span) * 100), eligible: 1 };
  }
  const v = sum(es.map((e) => e.amount)); return { done: clamp(v), raw: v, total: 100, expected: g.kind === 'manuell' && g.target_date ? r6(linear * 100) : null, progress: clamp(v), eligible: 1 };
}
const visible = (g: Goal, view: View) => (view === 'gemeinsam' ? g.visibility === 'shared' : g.visibility === 'private' ? g.owner_id === view : g.for_user === view || (g.per_person && !g.for_user));
/** Ziele, die in einer Sicht erscheinen. In der gemeinsamen Sicht nie etwas Privates, auch nicht das eigene. */
export const goalsIn = (d: GoalData, view: View) => d.goals.filter((g) => g.period_id === d.period.id && visible(g, view));
export function activePeople(d: GoalData, g: Goal) { return d.members.filter((u) => d.participants.find((p) => p.goal_id === g.id && p.user_id === u)?.active !== false); }
/** Einträge, die in einer Sicht zählen */
export function entriesFor(d: GoalData, g: Goal, view: View): Entry[] { const es = d.entries.filter((e) => e.goal_id === g.id); if (view !== 'gemeinsam' && g.per_person) return es.filter((e) => e.user_id === view); if (g.visibility === 'private') return es; return es.filter((e) => !e.is_private && (!g.per_person || d.participants.some((p) => p.goal_id === g.id && p.user_id === e.user_id && p.share))); }
const KIND_TEXT: Record<Goal['kind'], string> = { meilensteine: 'Gewicht erledigter Meilensteine ÷ Gewicht aller Meilensteine', checkliste: 'Erledigte Punkte ÷ alle Punkte', menge: '(Stand − Startwert) ÷ (Ziel − Startwert)', finanziell: '(Stand − Startwert) ÷ (Ziel − Startwert)', gewohnheit: 'Erledigte Einheiten ÷ Jahresziel', manuell: 'Eure eigene Einschätzung', vision: 'Langfristig, ohne Jahresfrist', wochenlimit: 'Obergrenze, keine Prozentwertung' };
export function goalMetrics(d: GoalData, g: Goal, view: View, day: string, today = day): Metrics {
  const t = targetAt(d, g, day), weight = weightAt(d, 'goal_id', g.id, g.weight ?? g.priority, day), base = { goal: g, unit: t.unit, start: t.start, weight, people: [] as Metrics['people'], problem: null as string | null, formula: KIND_TEXT[g.kind] }; const archived = !!g.archived_at && dayIn(g.archived_at) <= day, paused = isPaused(d, g, day);
  if (g.kind === 'wochenlimit') return { ...base, progress: null, done: 0, total: t.target, remaining: null, extra: 0, expectedUnits: null, expected: null, adherence: null, state: archived ? 'archiviert' : 'limit', counted: false, exclusion: 'Wöchentliche Obergrenze, zählt nicht in Prozent', eligible: 0 };
  let p: Part, exclusion: string | null = null;
  if (g.kind === 'meilensteine' || g.kind === 'checkliste') {
    const ms = d.milestones.filter((m) => m.goal_id === g.id && (!m.done_at || dayIn(m.created_at) <= day || dayIn(m.done_at) <= day)), w = (m: (typeof ms)[number]) => (g.kind === 'checkliste' ? 1 : m.weight), ok = ms.filter((m) => m.done_at && dayIn(m.done_at) <= day), all = sum(ms.map(w)), { from, to } = goalRange(d, g), span = activeDays(d, g, from, to), lin = span && day >= from ? activeDays(d, g, from, min(day, to)) / span : 0;
    const due = ms.some((m) => m.due_on), exp = due ? sum(ms.filter((m) => (m.due_on ?? to) < day || (m.due_on ?? to) === day && day < today || ok.includes(m)).map(w)) : all * lin; p = { done: ok.length, raw: ok.length, total: ms.length, progress: all ? clamp((sum(ok.map(w)) / all) * 100) : null, expected: all ? r6((exp / all) * ms.length) : null, eligible: ms.length };
    const e = all ? clamp((exp / all) * 100) : null; if (!all) base.problem = 'Noch keine Meilensteine'; return finish(p, e);
  }
  if (g.per_person && view === 'gemeinsam') {
    const people = activePeople(d, g), waiting = people.filter((u) => !d.participants.some((x) => x.goal_id === g.id && x.user_id === u && x.share)); if (waiting.length || !people.length) exclusion = 'Noch nicht von beiden freigegeben';
    const parts = exclusion ? [] : people.map((u) => ({ id: u, ...measure(d, g, entriesFor(d, g, 'gemeinsam').filter((e) => e.user_id === u), day, today) })); base.people = parts.map(({ id, done, total, progress }) => ({ id, done, total, progress }));
    // je Person gedeckelt, damit ein Überschuss der einen Person keine Lücke der anderen verdeckt
    const tot = sum(parts.map((x) => x.total ?? 0)), counts = g.kind === 'gewohnheit'; p = !parts.length ? { done: 0, raw: 0, total: null, progress: null, expected: null, eligible: 0 } : { done: sum(parts.map((x) => x.done)), raw: 0, total: tot, eligible: sum(parts.map((x) => x.eligible)), progress: parts.some((x) => x.progress == null) ? null : counts && tot ? clamp((sum(parts.map((x) => Math.min(x.done, x.total!))) / tot) * 100) : sum(parts.map((x) => x.progress!)) / parts.length, expected: parts.some((x) => x.expected == null) ? null : sum(parts.map((x) => x.expected!)) }; if (!counts && parts.length > 1) { const n = parts.length, s = t.start; p = { ...p, done: r6(p.done / n), total: t.target ?? 100, expected: p.expected == null ? null : r6(p.expected / n) }; base.start = s; }
  } else p = measure(d, g, entriesFor(d, g, view), day, today);
  if (!exclusion && p.progress == null) base.problem = g.kind === 'gewohnheit' && !p.eligible ? 'Im Zeitraum gibt es keinen passenden Termin' : t.target == null ? 'Noch kein Zielwert' : 'Zielwert und Startwert sind gleich';
  const span = (p.total ?? 0) - (g.kind === 'gewohnheit' || g.kind === 'manuell' ? 0 : t.start); return finish(p, p.expected == null || !span ? null : clamp(((p.expected - (g.kind === 'gewohnheit' || g.kind === 'manuell' ? 0 : t.start)) / span) * 100));
  function finish(x: Part, expected: number | null): Metrics {
    const manualDone = (g.kind === 'manuell' || g.kind === 'vision') && !!g.completed_at && dayIn(g.completed_at) <= day, progress = manualDone ? 100 : x.progress, down = x.total != null && x.total < base.start, full = progress != null && progress >= 100;
    if (!exclusion) exclusion = archived ? 'Archiviert' : g.include_in_year === false ? 'Von euch ausgenommen' : g.kind === 'vision' && !g.include_in_year ? 'Langfristige Vision' : progress == null ? base.problem ?? 'Nicht berechenbar' : null;
    const over = x.total == null ? 0 : Math.max(0, down ? x.total - x.done : x.done - x.total), rem = x.total == null ? null : Math.max(0, down ? x.done - x.total : x.total - x.done), b = g.kind === 'gewohnheit' || g.kind === 'manuell' || g.kind === 'meilensteine' || g.kind === 'checkliste' ? 0 : base.start;
    const adherence = expected == null || x.expected == null ? null : g.kind === 'meilensteine' ? (expected > 0 ? ((progress ?? 0) / expected) * 100 : null) : x.expected - b !== 0 ? ((x.done - b) / (x.expected - b)) * 100 : null;
    return { ...base, progress, done: x.done, total: x.total, remaining: g.kind === 'vision' && x.total === 100 && t.target == null ? null : rem, extra: g.kind === 'manuell' ? 0 : r6(over), expectedUnits: x.expected, expected, adherence: adherence == null ? null : Math.max(0, adherence), state: archived ? 'archiviert' : full ? 'abgeschlossen' : paused ? 'pausiert' : (progress ?? 0) > 0 ? 'aktiv' : 'offen', counted: !exclusion, exclusion, eligible: x.eligible };
  }
}
export type CategoryScore = { category: Row<'goal_categories'>; weight: number; progress: number | null; expected: number | null; goals: Metrics[] };
export type Year = { day: string; view: View; progress: number | null; expected: number | null; adherence: number | null; categories: CategoryScore[]; metrics: Metrics[]; counts: { total: number; done: number; active: number; open: number; paused: number; counted: number }; elapsed: number; daysLeft: number; daysTotal: number };
const avg = (xs: { w: number; v: number }[]) => { const w = xs.reduce((s, x) => s + x.w, 0); return w > 0 ? xs.reduce((s, x) => s + x.w * x.v, 0) / w : null; };
/** Jahresstand: gewichteter Schnitt je Bereich, daraus gewichteter Schnitt der Bereiche. */
export function yearStatus(d: GoalData, view: View, asOf: string, today = asOf): Year {
  const b = periodBounds(d.period.year), day = min(max(asOf, plus(b.from, -1)), b.to), gs = goalsIn(d, view), metrics = gs.map((g) => goalMetrics(d, g, view, day, today));
  const categories = [...d.categories].sort((a, c) => a.position - c.position).map((category) => { const goals = metrics.filter((m) => m.goal.category_id === category.id), c = goals.filter((m) => m.counted); return { category, weight: weightAt(d, 'category_id', category.id, category.weight, day), goals, progress: avg(c.map((m) => ({ w: m.weight, v: m.progress! }))), expected: avg(c.map((m) => ({ w: m.weight, v: m.expected ?? m.progress! }))) }; });
  // Ziele ohne Bereich bilden zusammen einen eigenen Bereich mit Gewicht 1
  const loose = metrics.filter((m) => !m.goal.category_id || !d.categories.some((c) => c.id === m.goal.category_id)); if (loose.length) { const c = loose.filter((m) => m.counted); categories.push({ category: { id: 'ohne', name: 'Ohne Bereich', key: 'ohne', position: 99, weight: 1 } as Row<'goal_categories'>, weight: 1, goals: loose, progress: avg(c.map((m) => ({ w: m.weight, v: m.progress! }))), expected: avg(c.map((m) => ({ w: m.weight, v: m.expected ?? m.progress! }))) }); }
  const use = categories.filter((c) => c.progress != null), progress = avg(use.map((c) => ({ w: c.weight, v: c.progress! }))), expected = avg(use.map((c) => ({ w: c.weight, v: c.expected! }))), rated = metrics.filter((m) => m.state !== 'limit' && m.state !== 'archiviert' && m.goal.kind !== 'vision' || (m.goal.kind === 'vision' && m.goal.include_in_year && m.state !== 'archiviert')).filter((m) => m.goal.include_in_year !== false), n = (s: State) => rated.filter((m) => m.state === s).length, daysTotal = daysBetween(b.from, b.to), past = day < b.from ? 0 : daysBetween(b.from, day);
  return { day, view, progress, expected, adherence: expected && progress != null ? (progress / expected) * 100 : null, categories, metrics, counts: { total: rated.length, done: n('abgeschlossen'), active: n('aktiv'), open: n('offen'), paused: n('pausiert'), counted: metrics.filter((m) => m.counted).length }, elapsed: (past / daysTotal) * 100, daysLeft: daysTotal - past, daysTotal };
}
/** Stand am Ende jedes Monats; gespeicherte Momentaufnahmen haben Vorrang, damit alte Berichte unverändert bleiben. */
export function monthly(d: GoalData, view: View, today: string, snaps: Row<'goal_progress_snapshots'>[] = []) {
  return Array.from({ length: 12 }, (_, i) => { const first = `${d.period.year}-${String(i + 1).padStart(2, '0')}-01`, last = plus(i === 11 ? `${d.period.year + 1}-01-01` : `${d.period.year}-${String(i + 2).padStart(2, '0')}-01`, -1); if (first > today) return { month: first, progress: null, expected: null }; const day = min(last, today), s = last < today ? snaps.find((x) => x.period_id === d.period.id && x.day === last && (view === 'gemeinsam' ? !x.user_id : x.user_id === view)) : undefined, y = s ? null : yearStatus(d, view, day, today); return { month: first, progress: s ? s.progress : y!.progress, expected: s ? s.expected : y!.expected }; });
}
/** Veränderung seit dem letzten Tag des Vormonats in Prozentpunkten */
export function sinceLastMonth(d: GoalData, view: View, today: string, snaps: Row<'goal_progress_snapshots'>[] = []) { const last = plus(`${today.slice(0, 7)}-01`, -1), now = yearStatus(d, view, today, today).progress; if (now == null) return null; if (last < `${d.period.year}-01-01`) return now; const s = snaps.find((x) => x.period_id === d.period.id && x.day === last && (view === 'gemeinsam' ? !x.user_id : x.user_id === view)); return now - ((s ? s.progress : yearStatus(d, view, last, today).progress) ?? 0); }
/** Serie erfüllter Tage; der laufende Tag unterbricht nicht */
export function streak(m: Map<string, DayInfo>, today: string) { let n = m.get(today)?.complete ? 1 : 0; for (let x = plus(today, -1); m.get(x)?.complete; x = plus(x, -1)) n++; return n; }
/** „Heute 3 von 5 Min.“ */
export function dayText(g: Goal, i: DayInfo | undefined, unit = 'Min.') { const v = i?.raw ?? 0, lo = g.daily_min ?? 1, n = (x: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(Math.floor(x + 1e-9)); if (g.daily_cap && v >= g.daily_cap) return `Tageslimit erreicht · ${n(g.daily_cap)} ${unit}`; return v >= lo ? `Heute geschafft · ${n(v)} ${unit}` : `Heute ${n(v)} von ${n(lo)} ${unit}`; }
export type Week = { week: string; done: number; planned: number; unclear: number; limit: number; reached: boolean; over: boolean; list: Row<'outings'>[] };
/** Wochenstand der Ausflüge. Zählt nach Starttag; 0 bis 4 sind gleich gut. */
export function outingWeek(all: Row<'outings'>[], limit: number, anyDay: string, today: string): Week { const week = monday(anyDay), list = all.filter((o) => o.status !== 'abgesagt' && monday(o.start_date) === week).sort((a, b) => a.start_date.localeCompare(b.start_date)), done = list.filter((o) => o.status === 'erlebt').length, unclear = list.filter((o) => o.status === 'geplant' && o.start_date < today).length; return { week, done, planned: list.length - done - unclear, unclear, limit, reached: list.length >= limit, over: done > limit, list }; }
export const outingText = (w: Week, now = true) => `${w.done} ${w.done === 1 ? 'Ausflug' : 'Ausflüge'}${now ? ' diese Woche' : ''} · maximal ${w.limit}`;
/** Die Zeitfilter des Dashboards: Zuwachs im Zeitraum */
export function rangeStart(r: 'jahr' | 'quartal' | 'monat' | 'woche', today: string) { const y = today.slice(0, 4), m = +today.slice(5, 7); return r === 'jahr' ? `${y}-01-01` : r === 'monat' ? `${today.slice(0, 7)}-01` : r === 'woche' ? monday(today) : `${y}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, '0')}-01`; }
/** Ein nächster Schritt aus den Daten, ohne Druck und ohne Vergleich zwischen Personen */
export function nextStep(d: GoalData, m: Metrics, day: string): string {
  const g = m.goal, mm = d.milestones.filter((x) => x.goal_id === g.id && !x.done_at).sort((a, b) => (a.due_on ?? '9').localeCompare(b.due_on ?? '9') || a.position - b.position)[0], n = (x: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(x);
  if (m.state === 'abgeschlossen') return 'Geschafft. Genießt es.'; if (m.state === 'pausiert') return 'Ruht gerade. Es geht weiter, wenn es passt.'; if (mm) return mm.title; if (m.problem) return `${m.problem}: in „Bearbeiten“ ergänzen`; if (m.exclusion === 'Noch nicht von beiden freigegeben') return 'Jede Person entscheidet selbst, ob sie ihren Fortschritt teilt';
  if (g.kind === 'gewohnheit') return g.freq === 'taeglich' ? 'Heute ein kleiner Schritt' : m.expectedUnits != null && m.done >= m.expectedUnits ? 'Ihr liegt im Plan' : `${g.per_freq} pro ${g.freq === 'woechentlich' ? 'Woche' : 'Monat'} reichen`; if (g.kind === 'manuell') return 'Kurz einschätzen, wo ihr steht'; if (m.remaining != null && m.remaining > 0) { const left = Math.max(1, Math.ceil(daysBetween(day, goalRange(d, g).to) / 30.4)); return m.unit && g.kind === 'menge' ? `Noch ${n(m.remaining)} ${m.unit}, etwa ${n(Math.ceil(m.remaining / left * 10) / 10)} im Monat` : `Noch ${n(m.remaining)} ${m.unit ?? ''}`.trim(); } return 'Den ersten Schritt festlegen';
}
/** Nur Gemeinsames: Grundlage für jeden Server-Rückblick, auch wenn die Service-Rolle mehr lesen könnte. */
export function sharedOnly(d: GoalData): GoalData { const goals = d.goals.filter((g) => g.visibility === 'shared'), ids = new Set(goals.map((g) => g.id)), per = new Map(goals.map((g) => [g.id, g.per_person])), k = <X extends { goal_id: string }>(a: X[]) => a.filter((x) => ids.has(x.goal_id)), participants = k(d.participants); return { ...d, goals, targets: k(d.targets), milestones: k(d.milestones), participants, pauses: k(d.pauses), targetHistory: k(d.targetHistory), weightHistory: d.weightHistory.filter((w) => !w.goal_id || ids.has(w.goal_id)), entries: k(d.entries).filter((e) => !e.is_private && (!per.get(e.goal_id) || participants.some((p) => p.goal_id === e.goal_id && p.user_id === e.user_id && p.share))) }; }
