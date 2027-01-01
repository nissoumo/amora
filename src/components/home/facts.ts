'use client';
import { useMemo } from 'react';
import { useMe } from '@/lib/data/me';
import { useRows } from '@/lib/data/store';
import { monday, plus, today } from '@/lib/dates';
import { buildEntries } from '@/lib/domain/calendar';
import { daySummary } from '@/lib/domain/summary';
import { useRules } from '../form';
/** Alles, was heute zählt. Eine Quelle für Begrüßung, Tagesansicht und Kacheln. */
export function useDayFacts() {
  const { userId } = useMe(), { map } = useRules(), day = today();
  const tasks = useRows('tasks', { scoped: true }).rows, events = useRows('calendar_events', { scoped: true }).rows, items = useRows('shopping_items').rows, lists = useRows('shopping_lists').rows, trips = useRows('trips', { scoped: true }).rows, plans = useRows('meal_plans').rows, acts = useRows('trip_activities').rows, workouts = useRows('workout_sessions').rows;
  return useMemo(() => {
    const open = tasks.filter((t) => t.status !== 'erledigt' && !t.archived_at && (t.visibility === 'shared' || t.owner_id === userId)), dueToday = open.filter((t) => t.due_date === day), overdue = open.filter((t) => t.due_date && t.due_date < day);
    const entries = buildEntries(day, plus(day, 60), { events, rules: map, tasks, trips, activities: acts, workouts, holidays: true }), todays = entries.filter((e) => e.day === day), cal = entries.filter((e) => ['event', 'activity'].includes(e.source) && !e.done);
    const shared = new Set(lists.filter((l) => l.visibility === 'shared').map((l) => l.id)), act = items.filter((i) => shared.has(i.list_id) && !i.cleared_at);
    const prep = cal.find((e) => e.kind === 'meal_prep' && e.day <= plus(day, 7))?.day ?? (plans.some((p) => p.week_start === plus(monday(day), 7)) ? plus(monday(day), 6) : null);
    const evToday = cal.filter((e) => e.day === day && e.kind !== 'meal_prep'), next = cal.find((e) => e.day > day && e.kind !== 'meal_prep' && e.day <= plus(day, 14));
    const text = daySummary({ tasks: dueToday.length, overdue: overdue.length, events: evToday.map((e) => ({ title: e.title, time: e.time })), shopOpen: act.filter((i) => !i.done).length, shopDone: act.filter((i) => i.done).length, prepDay: prep, today: day, next: next ? { title: next.title, date: next.day } : null });
    return { text, dueToday, overdue, entries, todays, cal, prep, shopping: act, doneToday: tasks.filter((t) => t.due_date === day && t.status === 'erledigt').length };
  }, [tasks, events, items, lists, trips, plans, acts, workouts, map, day, userId]);
}
