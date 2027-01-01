import type { Row } from '../database.types';
import { plus, today } from '../dates';
export type Task = Row<'tasks'>;
export const TASK_CATEGORIES = ['Haushalt', 'Arbeit', 'Familie', 'Gesundheit', 'Hochzeit', 'Einkaufen', 'Finanzen', 'Persönliches'];
export const PRIORITIES = [['0', 'Niedrig'], ['1', 'Normal'], ['2', 'Hoch'], ['3', 'Dringend']] as const;
export const TASK_VIEWS = [['heute', 'Heute'], ['morgen', 'Morgen'], ['woche', 'Diese Woche'], ['demnaechst', 'Demnächst'], ['ueberfaellig', 'Überfällig'], ['meine', 'Meine Aufgaben'], ['gemeinsame', 'Gemeinsame Aufgaben'], ['erledigt', 'Erledigt'], ['archiv', 'Archiv']] as const;
export type TaskView = typeof TASK_VIEWS[number][0];
export function inView(t: Task, v: TaskView, me: string, day = today()): boolean {
  if (v === 'archiv') return !!t.archived_at; if (t.archived_at) return false;
  if (v === 'erledigt') return t.status === 'erledigt'; if (t.status === 'erledigt') return false;
  const d = t.due_date, sunday = plus(day, (7 - new Date(`${day}T12:00:00Z`).getUTCDay()) % 7);
  switch (v) {
    case 'heute': return !!d && d <= day; case 'morgen': return d === plus(day, 1); case 'woche': return !!d && d >= day && d <= sunday;
    case 'demnaechst': return !d || d > sunday; case 'ueberfaellig': return !!d && d < day;
    case 'meine': return t.assignee_id === me; case 'gemeinsame': return t.visibility === 'shared' && !t.assignee_id;
  }
}
export const byDue = (a: Task, b: Task) => (a.due_date ?? '9').localeCompare(b.due_date ?? '9') || a.position - b.position || b.priority - a.priority || (a.due_time ?? '99').localeCompare(b.due_time ?? '99') || a.created_at.localeCompare(b.created_at);
