import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...a: ClassValue[]) => twMerge(clsx(a));
export const eur = (n: number | null | undefined, digits = 2) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n ?? 0);
export const num = (n: number | null | undefined, d = 2) => (n == null ? '' : new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }).format(n));
export const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;
/** Zahlwörter bis zwölf für Fließtext */
export const wort = (n: number) => ['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] ?? String(n);
export const sum = <T,>(a: T[], f: (x: T) => number | null | undefined) => a.reduce((s, x) => s + (f(x) ?? 0), 0);
export const groupBy = <T,>(a: T[], f: (x: T) => string) => a.reduce<Record<string, T[]>>((m, x) => { (m[f(x)] ??= []).push(x); return m; }, {});
export const haptic = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* nicht unterstützt */ } };
export const errorText = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : 'Unbekannter Fehler');
export async function api<T = unknown>(url: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  const r = await fetch(url, { method, headers: body === undefined ? undefined : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Der Server antwortet mit Fehler ${r.status}.`);
  return j as T;
}
