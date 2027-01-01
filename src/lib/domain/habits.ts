import { monday, plus } from '../dates';
/** Serien zählen in Wochen mit erreichtem Wochenziel. Die laufende Woche unterbricht nie eine Serie. */
export function habitStats(days: string[], target: number, day: string, since: string) {
  const set = new Set(days), wk = (m: string) => [0, 1, 2, 3, 4, 5, 6].filter((i) => set.has(plus(m, i))).length, cur = monday(day), week = wk(cur); let streak = week >= target ? 1 : 0; for (let m = plus(cur, -7); wk(m) >= target; m = plus(m, -7)) streak++;
  const first = [...days, since].sort()[0], from = first > plus(day, -29) ? first : plus(day, -29); let n = 0, hit = 0; for (let d = from; d <= day; d = plus(d, 1)) { n++; if (set.has(d)) hit++; }
  return { week, streak, rate: n ? Math.min(100, Math.round((hit / (n * target / 7)) * 100)) : 0 };
}
