'use client';
import { useMemo } from 'react';
import { today } from '../dates';
import { monthly, sinceLastMonth, yearStatus, type GoalData } from '../domain/goals';
import { useMe } from './me';
import { useRows } from './store';
/** Alle Zieldaten eines Jahres, so wie RLS sie dieser Person zeigt */
export function useGoals(year = +today().slice(0, 4)) {
  const { people } = useMe(), periods = useRows('goal_periods'), goals = useRows('goals'), categories = useRows('goal_categories'), targets = useRows('goal_targets'), milestones = useRows('goal_milestones'), entries = useRows('goal_progress_entries'), participants = useRows('goal_participants'), pauses = useRows('goal_pauses'), targetHistory = useRows('goal_target_history'), weightHistory = useRows('goal_weight_history'), outings = useRows('outings'), snaps = useRows('goal_progress_snapshots');
  const q = [periods, goals, categories, targets, milestones, entries, participants, pauses, targetHistory, weightHistory, outings], loading = q.some((x) => x.loading), period = periods.rows.find((p) => p.year === year), key = people.map((p) => p.id).join();
  const data = useMemo<GoalData | null>(() => (period && !loading ? { period, goals: goals.rows, categories: categories.rows, targets: targets.rows, milestones: milestones.rows, entries: entries.rows, participants: participants.rows, pauses: pauses.rows, targetHistory: targetHistory.rows, weightHistory: weightHistory.rows, outings: outings.rows, members: key.split(',') } : null), [period, loading, goals.rows, categories.rows, targets.rows, milestones.rows, entries.rows, participants.rows, pauses.rows, targetHistory.rows, weightHistory.rows, outings.rows, key]);
  return { q, loading, data, period, periods: periods.rows, snaps: snaps.rows, goals: goals.rows };
}
export function useYear(d: GoalData | null, view: string, snaps: ReturnType<typeof useGoals>['snaps']) { const day = today(); return useMemo(() => (d ? { now: yearStatus(d, view, day, day), months: monthly(d, view, day, snaps), since: sinceLastMonth(d, view, day, snaps) } : null), [d, view, snaps, day]); }
/** Gültige Wochenobergrenze oder null, wenn es keine gibt */
export function useOutingLimit() { const g = useRows('goals').rows.filter((x) => x.kind === 'wochenlimit' && !x.archived_at && x.visibility === 'shared'), t = useRows('goal_targets').rows, v = g.map((x) => t.find((y) => y.goal_id === x.id)?.target_value).filter((x): x is number => x != null); return v.length ? Math.max(...v) : null; }
