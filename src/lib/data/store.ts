'use client';
/**
 * Lokal zuerst: Jede Tabelle liegt vollständig im Query-Cache (IndexedDB-gesichert). Schreibzugriffe wirken sofort,
 * landen in einer dauerhaften Warteschlange und werden der Reihe nach übertragen. Konflikte: Es werden nur geänderte
 * Felder gesendet, dadurch überschreiben zwei Geräte einander nur beim selben Feld (letzter Stand gewinnt).
 */
import { QueryClient, useQuery } from '@tanstack/react-query';
import { get, set } from 'idb-keyval';
import { toast } from 'sonner';
import { useMemo, useSyncExternalStore } from 'react';
import { supabase } from '../supabase/client';
import type { Insert, Row, Tables, Update } from '../database.types';
import { useScope } from './scope';

export type T = keyof Tables;
type Op = { n: number; table: T; kind: 'insert' | 'update' | 'delete'; id: string; data?: Record<string, unknown>; notBefore?: number };
type AnyRow = Record<string, unknown> & { id: string };

export const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, gcTime: 1000 * 60 * 60 * 24 * 14, retry: 2, networkMode: 'always', refetchOnWindowFocus: true } } });

let queue: Op[] = [], seq = 0, loaded: Promise<void> | null = null, realtime = false, owner = '';
const listeners = new Set<() => void>(); const EMPTY = { pending: 0, realtime: false }; let snap = EMPTY;
const emit = () => { snap = { pending: queue.length, realtime }; listeners.forEach((l) => l()); };
const KEY = () => `oura-outbox:${owner}`;
const persist = () => set(KEY(), queue).catch(() => {});
export const setRealtime = (v: boolean) => { if (v !== realtime) { realtime = v; emit(); } };
export const useSync = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => snap, () => EMPTY);

export function startStore(userId: string) {
  owner = userId;
  return (loaded ??= get<Op[]>(KEY()).then((q) => { queue = [...(q ?? []), ...queue]; seq = Math.max(0, ...queue.map((o) => o.n)) + 1; emit(); flush(); }).catch(() => {}));
}
const applyOps = (table: T, rows: AnyRow[]) => queue.filter((o) => o.table === table).reduce(applyOp, rows);
function applyOp(rows: AnyRow[], o: Op): AnyRow[] {
  if (o.kind === 'delete') return rows.filter((r) => r.id !== o.id);
  if (o.kind === 'update') return rows.map((r) => (r.id === o.id ? { ...r, ...o.data } : r));
  return rows.some((r) => r.id === o.id) ? rows : [...rows, { ...o.data, id: o.id }];
}
async function fetchAll(table: T): Promise<AnyRow[]> {
  const out: AnyRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase().from(table as 'tasks').select('*').order(table === 'dashboard_widgets' ? 'kind' as 'id' : table === 'user_preferences' ? 'user_id' as 'id' : table === 'household_members' ? 'user_id' as 'id' : 'id').range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data as unknown as AnyRow[])); if (data.length < 1000) return applyOps(table, out);
  }
}
/** Was offline gebraucht wird, unabhängig davon, welche Seite zuerst offen war */
export const prefetchOffline = () => (['tasks', 'subtasks', 'task_comments', 'recurring_rules', 'calendar_events', 'shopping_lists', 'shopping_items', 'product_stats', 'pantry_items', 'goals', 'goal_progress_entries'] as T[]).forEach((t) => void qc.prefetchQuery({ queryKey: [t], queryFn: () => fetchAll(t) }));
const isNetwork = (m: string) => /fetch|network|load failed|502|503|504/i.test(m);
let timer: ReturnType<typeof setTimeout> | undefined;
/** Überträgt alles Offene. Läuft schon eine Übertragung, wird auf genau diese gewartet. */
export const flush = (): Promise<void> => (running ??= send().finally(() => { running = null; }));
let running: Promise<void> | null = null;
async function send(): Promise<void> {
  const touched = new Set<T>();
  try {
    await loaded;
    for (;;) {
      const now = Date.now(), op = queue.find((o) => !o.notBefore || o.notBefore <= now);
      if (!op) break;
      if (!navigator.onLine) break;
      const t = supabase().from(op.table as 'tasks');
      const r = op.kind === 'insert' ? await t.upsert({ ...op.data, id: op.id } as never, { ignoreDuplicates: true }) : op.kind === 'update' ? await t.update(op.data as never).eq('id', op.id) : await t.delete().eq('id', op.id);
      if (r.error && (isNetwork(r.error.message) || r.status === 0 || r.status === 401)) break; // bleibt in der Warteschlange
      queue = queue.filter((o) => o.n !== op.n); persist(); emit(); touched.add(op.table);
      if (r.error && !(r.error.code === '23505' && ['achievements', 'outings', 'goal_participants'].includes(op.table))) toast.error('Das konnte nicht gespeichert werden.', { description: r.error.message });
    }
  } finally {
    touched.forEach((t) => qc.invalidateQueries({ queryKey: [t] })); if (touched.size) related.forEach(([a, b]) => touched.has(a) && qc.invalidateQueries({ queryKey: [b] }));
    clearTimeout(timer); if (queue.length) { const wait = Math.min(...queue.map((o) => o.notBefore ?? 0)) - Date.now(); timer = setTimeout(flush, Math.max(wait, queue.some((o) => !o.notBefore) ? 5000 : 50)); }
  }
}
// Datenbank-Trigger ändern auch diese Tabellen
const related: [T, T][] = [['goal_milestones', 'goals'], ['savings_deposits', 'savings_goals'], ['savings_deposits', 'wishes'], ['tasks', 'subtasks'], ['shopping_items', 'product_stats'], ['recurring_rules', 'tasks'],
  ...(['workout_sessions', 'meal_plans', 'trips', 'memory_entries', 'tasks', 'savings_deposits', 'goal_activity_links'] as T[]).map((t) => [t, 'goal_progress_entries'] as [T, T]), ['tasks', 'goal_milestones'], ['calendar_events', 'outings'], ['trips', 'outings'], ['goal_targets', 'goal_target_history'], ['goals', 'goal_weight_history'], ['goal_categories', 'goal_weight_history']];

function push(op: Omit<Op, 'n'>) {
  const o = { ...op, n: seq++ }; queue.push(o); persist(); emit();
  if (!navigator.onLine) navigator.serviceWorker?.ready.then((r) => (r as unknown as { sync?: { register: (t: string) => Promise<void> } }).sync?.register('oura-flush')).catch(() => {});
  qc.cancelQueries({ queryKey: [op.table] });
  qc.setQueryData<AnyRow[]>([op.table], (rows) => (rows ? applyOp(rows, o) : rows)); void flush(); return o;
}
let defaults: Record<string, unknown> = {};
export const setDefaults = (d: Record<string, unknown>) => { defaults = d; };

export const db = {
  insert<K extends T>(table: K, data: Partial<Insert<K>>): string {
    const id = (data as { id?: string }).id ?? crypto.randomUUID();
    // Anzeigewerte, die sonst erst der Server setzt
    const now = new Date().toISOString(); const shown = { ...defaults, created_at: now, updated_at: now, ...data, id };
    const o = { table, kind: 'insert' as const, id, data: data as Record<string, unknown> };
    push(o); qc.setQueryData<AnyRow[]>([table], (rows) => rows?.map((r) => (r.id === id ? { ...shown, ...r } : r)));
    return id;
  },
  update<K extends T>(table: K, id: string, data: Update<K>) { push({ table, kind: 'update', id, data: data as Record<string, unknown> }); },
  /** Löschen mit fünf Sekunden Bedenkzeit */
  remove(table: T, id: string, label: string) {
    const o = push({ table, kind: 'delete', id, notBefore: Date.now() + 5500 });
    toast(`${label} gelöscht`, { duration: 5000, action: { label: 'Rückgängig', onClick: () => { queue = queue.filter((x) => x.n !== o.n); persist(); emit(); qc.invalidateQueries({ queryKey: [table] }); } } });
  },
  removeNow(table: T, id: string) { push({ table, kind: 'delete', id }); },
  refresh: (...t: T[]) => Promise.all(t.map((x) => qc.invalidateQueries({ queryKey: [x] }))),
};

const never = () => () => {};
/** Beim Hydrieren wie auf dem Server ohne Daten rendern; der lokale Cache kann schon vorher gefüllt sein. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/** Alle sichtbaren Zeilen einer Tabelle. `scoped` beachtet den Umschalter Privat/Gemeinsam. */
export function useRows<K extends T>(table: K, opts: { scoped?: boolean; enabled?: boolean } = {}) {
  const { realtime: live } = useSync(); const scope = useScope(), ready = useHydrated();
  const q = useQuery({ queryKey: [table], queryFn: () => fetchAll(table), enabled: opts.enabled ?? true, refetchInterval: live ? false : 12_000 });
  const rows = useMemo(() => {
    const d = ((ready && q.data) || []) as unknown as Row<K>[];
    if (!opts.scoped || scope === 'alle') return d;
    return d.filter((r) => (r as { visibility?: string }).visibility === (scope === 'privat' ? 'private' : 'shared'));
  }, [q.data, scope, opts.scoped, ready]);
  return { rows, loading: !ready || q.isPending, error: q.data ? null : q.error, retry: () => q.refetch() };
}
export async function clearLocal() { queue = []; await set(KEY(), []).catch(() => {}); qc.clear(); loaded = null; }
