import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database, Json, Row, Tables } from '../database.types';
import { monday, plus, today as berlin } from '../dates';
import { yearStatus, type GoalData } from '../domain/goals';
import { buildReview, type Extras, type ReviewStats } from '../domain/review';
import { buildEntries } from '../domain/calendar';
import { adminClient } from '../supabase/server';
import { aiReady, structured, untrusted, UNTRUSTED_RULE } from './ai';
type SB = SupabaseClient<Database>;
async function all<K extends keyof Tables>(sb: SB, t: K, f?: [string, string | string[]]): Promise<Row<K>[]> { const out: Row<K>[] = []; for (let i = 0; ; i += 1000) { let q = sb.from(t as 'tasks').select('*').order('id').range(i, i + 999); if (f) q = Array.isArray(f[1]) ? q.in(f[0], f[1]) : q.eq(f[0], f[1]); const { data, error } = await q; if (error) throw new Error(error.message); out.push(...(data as unknown as Row<K>[])); if (data.length < 1000) return out; } }
/** Mit Nutzer-Client: was die Person sehen darf. Mit Service-Rolle: alles im Haushalt; dann vor jeder Ausgabe sharedOnly() anwenden. */
export async function loadGoals(sb: SB, household: string, year: number): Promise<GoalData | null> {
  const { data: period, error } = await sb.from('goal_periods').select('*').eq('household_id', household).eq('year', year).maybeSingle(); if (error) throw new Error(error.message); if (!period) return null;
  const goals = await all(sb, 'goals', ['period_id', period.id]), ids = goals.map((g) => g.id), by: [string, string[]] = ['goal_id', ids], hh: [string, string] = ['household_id', household], [categories, targets, milestones, entries, participants, pauses, targetHistory, weightHistory, outings, members] = await Promise.all([all(sb, 'goal_categories', hh), all(sb, 'goal_targets', by), all(sb, 'goal_milestones', by), all(sb, 'goal_progress_entries', by), all(sb, 'goal_participants', by), all(sb, 'goal_pauses', by), all(sb, 'goal_target_history', by), all(sb, 'goal_weight_history', hh), all(sb, 'outings', hh), sb.from('household_members').select('user_id').eq('household_id', household)]); if (members.error) throw new Error(members.error.message);
  return { period, goals, categories, targets, milestones, entries, participants, pauses, targetHistory, weightHistory, outings, members: members.data.map((m) => m.user_id) };
}
/** Tagesstand festhalten: eine gemeinsame Zeile ohne Privates und je Person eine, die nur sie selbst lesen kann */
export async function saveSnapshots(household: string, day: string) {
  const db = adminClient(), d = await loadGoals(db, household, +day.slice(0, 4)); if (!d) return; const rows = ['gemeinsam', ...d.members].map((v) => { const y = yearStatus(d, v, day, plus(day, 1)); return { household_id: household, period_id: d.period.id, user_id: v === 'gemeinsam' ? null : v, day, progress: y.progress, expected: y.expected, details: { counts: y.counts, adherence: y.adherence, categories: y.categories.map((c) => ({ key: c.category.key, weight: c.weight, progress: c.progress })), goals: y.metrics.map((m) => ({ id: m.goal.id, progress: m.progress, done: m.done, total: m.total, weight: m.weight, counted: m.counted })) } as unknown as Json }; });
  for (const r of rows) { const { error } = await db.from('goal_progress_snapshots').insert(r); if (error && error.code !== '23505') throw new Error(error.message); }
}
async function extras(household: string, to: string): Promise<Extras> {
  const db = adminClient(), sh = <T extends { visibility: string }>(a: T[]) => a.filter((x) => x.visibility === 'shared'), hh: [string, string] = ['household_id', household], [tasks, trips, events, rules, goals, media, achievements] = await Promise.all([all(db, 'tasks', hh), all(db, 'trips', hh), all(db, 'calendar_events', hh), all(db, 'recurring_rules', hh), all(db, 'savings_goals', hh), all(db, 'media_items', hh), all(db, 'achievements', hh)]), sg = sh(goals).map((g) => g.id), deposits = sg.length ? await all(db, 'savings_deposits', ['savings_goal_id', sg]) : [];
  return { tasks: sh(tasks).filter((t) => t.status === 'erledigt'), trips: sh(trips), events: buildEntries(plus(to, 1), plus(to, 14), { events: sh(events).filter((e) => !e.cancelled), rules: new Map(rules.map((r) => [r.id, r])) }).map((e) => ({ title: e.title, day: e.day })), deposits, media: sh(media).filter((m) => !m.removed_at), achievements: sh(achievements) };
}
const Text = z.object({ rueckblick: z.string(), vorschlag: z.string() });
/** Optionaler KI-Text zu fertigen Kennzahlen. Enthält er Prozentangaben, wird er verworfen: Zahlen kommen nur aus der Berechnung. */
async function write(household: string, kind: string, s: ReviewStats) {
  if (!aiReady()) return null; try { const t = await structured({ householdId: household, userId: null }, { feature: `rueckblick_${kind}`, schema: Text, system: `Du schreibst für ein Paar einen kurzen gemeinsamen Rückblick auf Deutsch, in der Ihr-Form: warm, ruhig, ohne Druck. ${UNTRUSTED_RULE}
- "rueckblick": zwei bis vier Sätze zu dem, was gelungen ist. Nur, was im Material steht. Keine Prozentzahlen, keine eigenen Berechnungen.
- "vorschlag": ein bis zwei Sätze mit einer realistischen Anregung für die kommende Zeit, passend zu Terminen und Reisen.
- Nie vergleichen, wer mehr geschafft hat. Keine Schuldgefühle. Nichts über Religion, Gesundheit, Kinderwunsch oder die Beziehung deuten.`, input: untrusted('kennzahlen', JSON.stringify({ ...s, photos: s.photos.length })) }); return /%|prozent/i.test(t.rueckblick + t.vorschlag) ? null : t; } catch (e) { console.error('[rueckblick]', e instanceof Error ? e.message : ''); return null; }
}
export type ReviewKind = 'woche' | 'monat' | 'jahr';
/** Erstellt oder erneuert einen Rückblick. Eure Notiz bleibt erhalten. */
export async function makeReview(household: string, kind: ReviewKind, day: string, withText = true): Promise<ReviewStats | null> {
  const t = berlin(), year = +day.slice(0, 4), d = await loadGoals(adminClient(), household, year); if (!d) return null; const week = monday(day), from = kind === 'woche' ? (week < `${year}-01-01` ? `${year}-01-01` : week) : kind === 'monat' ? `${day.slice(0, 7)}-01` : `${year}-01-01`, end = kind === 'woche' ? plus(week, 6) : kind === 'monat' ? plus(`${plus(from, 31).slice(0, 7)}-01`, -1) : `${year}-12-31`, to = end < t ? end : t; if (to < from) return null;
  const stats = buildReview(d, await extras(household, to), from, to, t), text = withText ? await write(household, kind, stats) : null, body = { household_id: household, stats: stats as unknown as Json, ...(text ? { text } : {}) }, db = adminClient();
  const r = kind === 'woche' ? await db.from('weekly_reviews').upsert({ ...body, week_start: week }, { onConflict: 'household_id,week_start' }) : kind === 'monat' ? await db.from('monthly_reviews').upsert({ ...body, month: from }, { onConflict: 'household_id,month' }) : await db.from('annual_reviews').upsert({ ...body, year }, { onConflict: 'household_id,year' }); if (r.error) throw new Error(r.error.message); return stats;
}
export const isLastSunday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() === 0 && plus(day, 7).slice(0, 7) !== day.slice(0, 7);
/** Für den Assistenten: fertige Zahlen aus Sicht der fragenden Person. Besonders Persönliches nur auf ausdrücklichen Wunsch. */
export async function coachData(sb: SB, household: string, userId: string, personal: boolean) {
  const t = berlin(), d = await loadGoals(sb, household, +t.slice(0, 4)); if (!d) return 'Für dieses Jahr sind noch keine Ziele eingerichtet (Seite Ziele).'; const r = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10), since = plus(`${t.slice(0, 7)}-01`, -1);
  const out = (view: string) => { const y = yearStatus(d, view, t, t), b = yearStatus(d, view, since, t); return { fortschritt_prozent: r(y.progress), erwartet_prozent: r(y.expected), planerfuellung_prozent: r(y.adherence), stand_ende_vormonat_prozent: r(b.progress), ziele_gesamt: y.counts.total, abgeschlossen: y.counts.done, in_bewegung: y.counts.active, nicht_begonnen: y.counts.open, pausiert: y.counts.paused, resttage: y.daysLeft, bereiche: y.categories.filter((c) => c.progress != null).map((c) => ({ name: c.category.name, prozent: r(c.progress) })), ziele: y.metrics.filter((m) => m.state !== 'archiviert' && (personal || !m.goal.sensitive)).map((m) => ({ id: m.goal.id, titel: m.goal.title, status: m.state, prozent: r(m.progress), erwartet_prozent: r(m.expected), stand: m.done, ziel: m.total, einheit: m.unit, noch_offen: m.remaining, prozent_seit_vormonat: m.progress == null ? null : r(m.progress - (b.metrics.find((x) => x.goal.id === m.goal.id)?.progress ?? 0)), zaehlt_im_jahr: m.counted, grund: m.exclusion, frist: m.goal.target_date, naechste_meilensteine: d.milestones.filter((x) => x.goal_id === m.goal.id && !x.done_at).slice(0, 2).map((x) => x.title) })), persoenliche_ziele_ausgelassen: personal ? 0 : y.metrics.filter((m) => m.goal.sensitive).length }; };
  return { stichtag: t, gemeinsam: out('gemeinsam'), nur_du: out(userId), diese_woche_ausfluege: d.outings.filter((o) => o.status !== 'abgesagt' && monday(o.start_date) === monday(t)).length };
}
