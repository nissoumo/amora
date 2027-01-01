'use client';
import { api } from './utils';
import { dayIn } from './dates';
/** Aufnahmezeit aus EXIF, sonst Dateidatum. Der Ort wird nicht ausgelesen. */
export async function takenAt(f: File): Promise<{ date: Date; sure: boolean }> {
  if (f.type.startsWith('image/')) try { const { default: ex } = await import('exifr'); const x = await ex.parse(f, ['DateTimeOriginal', 'CreateDate']); const d = x?.DateTimeOriginal ?? x?.CreateDate; if (d instanceof Date && !isNaN(+d)) return { date: d, sure: true }; } catch { /* keine EXIF-Daten */ }
  return { date: new Date(f.lastModified), sure: false };
}
const KEY = 'oura-uploads', saved = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } }, remember = (k: string, u: string | null) => { const s = saved(); if (u) s[k] = u; else delete s[k]; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* privat */ } };
const CHUNK = 320 * 1024 * 16; // Graph verlangt Vielfache von 320 KiB
/** Lädt in Teilen direkt zu OneDrive und setzt nach Abbruch an der letzten bestätigten Stelle fort. */
export async function uploadMedia(f: File, o: { taken: Date; visibility: 'shared' | 'private'; target?: string; album?: string | null; trip?: string | null; onProgress: (p: number) => void }) {
  const key = `${f.name}:${f.size}:${f.lastModified}`, taken = o.taken.toISOString(); let url: string | undefined = saved()[key], at = 0;
  if (url) { const s = await fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (s?.nextExpectedRanges?.[0]) at = +String(s.nextExpectedRanges[0]).split('-')[0]; else url = undefined; }
  if (!url) { url = (await api<{ uploadUrl: string }>('/api/media/upload', { name: f.name, size: f.size, mime: f.type, taken, target: o.target, trip: o.trip })).uploadUrl; remember(key, url); }
  let item: { id: string } | undefined, fails = 0;
  while (at < f.size) { const end = Math.min(at + CHUNK, f.size);
    try { const r = await fetch(url, { method: 'PUT', headers: { 'content-range': `bytes ${at}-${end - 1}/${f.size}` }, body: f.slice(at, end) }); if (r.status === 404) { remember(key, null); throw new Error('Die Upload-Sitzung ist abgelaufen. Bitte starte den Upload erneut.'); } if (!r.ok) throw new TypeError(`Status ${r.status}`); const j = await r.json(); if (j.id) item = j; at = end; fails = 0; o.onProgress(at / f.size); }
    catch (e) { if (!(e instanceof TypeError) || ++fails > 5) throw e instanceof TypeError ? new Error('Die Verbindung ist abgebrochen. Beim nächsten Versuch geht es an dieser Stelle weiter.') : e; await new Promise((ok) => setTimeout(ok, 1000 * 2 ** fails)); const s = await fetch(url).then((r) => r.json()).catch(() => null); if (s?.nextExpectedRanges?.[0]) at = +String(s.nextExpectedRanges[0]).split('-')[0]; } }
  if (!item) throw new Error('OneDrive hat den Upload nicht bestätigt.'); await api('/api/media/complete', { itemId: item.id, taken, visibility: o.visibility, album: o.album }); remember(key, null);
}
export const fileDay = (d: Date) => dayIn(d);
