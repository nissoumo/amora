import 'server-only';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { adminClient, userClient } from '../supabase/server';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const env = (k: string) => process.env[k] || undefined;
export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const safeEqual = (a: string, b: string) => crypto.timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
export const appUrl = () => (env('APP_URL') ?? 'http://localhost:3000').replace(/\/$/, '');

/** Einheitliche Fehlerbehandlung und Schutz gegen seitenfremde Schreibzugriffe */
export const route = <C,>(fn: (req: Request, ctx: C) => Promise<Response | object | void>) => async (req: Request, ctx: C): Promise<Response> => {
  try {
    if (req.method !== 'GET') {
      const o = req.headers.get('origin');
      const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
      if (o && new URL(o).host !== host && new URL(o).origin !== new URL(appUrl()).origin) throw new HttpError(403, 'Anfrage von fremder Seite abgelehnt.');
    }
    const r = await fn(req, ctx);
    return r instanceof Response ? r : NextResponse.json(r ?? { ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.issues[0]?.message ?? 'Ungültige Eingabe.' }, { status: 400 });
    // bewusst ohne Anfrageinhalt: keine persönlichen Daten im Protokoll
    console.error('[api]', new URL(req.url).pathname, e instanceof Error ? e.message : 'unbekannt');
    return NextResponse.json({ error: 'Auf dem Server ist etwas schiefgegangen. Bitte versuche es erneut.' }, { status: 500 });
  }
};
export async function body<S extends z.ZodType>(req: Request, schema: S, maxBytes = 200_000): Promise<z.infer<S>> {
  const text = await req.text(); if (text.length > maxBytes) throw new HttpError(413, 'Die Anfrage ist zu groß.');
  let j: unknown; try { j = JSON.parse(text || '{}'); } catch { throw new HttpError(400, 'Ungültiges Format.'); } return schema.parse(j);
}
export async function requireUser() {
  const sb = await userClient(); const { data } = await sb.auth.getUser(); if (!data.user) throw new HttpError(401, 'Bitte melde dich an.');
  const { data: m } = await sb.from('household_members').select('household_id, role').eq('user_id', data.user.id).maybeSingle();
  if (!m) throw new HttpError(403, 'Dein Konto gehört zu keinem Haushalt.');
  return { sb, admin: adminClient(), userId: data.user.id, email: data.user.email ?? '', householdId: m.household_id, role: m.role };
}
export async function limit(bucket: string, max: number, windowS: number) {
  const { data, error } = await adminClient().rpc('hit_rate_limit', { p_bucket: bucket, p_window_s: windowS, p_max: max });
  if (error) throw new Error(error.message); if (!data) throw new HttpError(429, 'Das waren viele Anfragen in kurzer Zeit. Bitte warte einen Moment.');
}
/** Erste Adresse aus X-Forwarded-For; wird nur gehasht gespeichert */
export const clientKey = (req: Request) => sha256((req.headers.get('x-forwarded-for') ?? 'lokal').split(',')[0]).slice(0, 24);

const key = () => { const k = Buffer.from(env('TOKEN_ENCRYPTION_KEY') ?? '', 'base64'); if (k.length !== 32) throw new HttpError(503, 'TOKEN_ENCRYPTION_KEY fehlt oder ist nicht 32 Byte lang.'); return k; };
export function encrypt(text: string) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv), d = Buffer.concat([c.update(text, 'utf8'), c.final()]); return `v1.${Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url')}`; }
export function decrypt(s: string) { const b = Buffer.from(s.slice(3), 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); }
/** Signierter Kurzzeit-Zustand für OAuth */
export function signState(v: object) { const p = Buffer.from(JSON.stringify({ ...v, exp: Date.now() + 600_000 })).toString('base64url'); return `${p}.${crypto.createHmac('sha256', key()).update(p).digest('base64url')}`; }
export function readState<V>(s: string): V { const [p, sig] = s.split('.'); if (!p || !sig || !safeEqual(sig, crypto.createHmac('sha256', key()).update(p).digest('base64url'))) throw new HttpError(400, 'Ungültige Rückkehr von der Anmeldung.'); const v = JSON.parse(Buffer.from(p, 'base64url').toString()); if (v.exp < Date.now()) throw new HttpError(400, 'Die Anmeldung ist abgelaufen. Bitte starte sie erneut.'); return v; }
