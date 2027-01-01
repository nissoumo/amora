import 'server-only';
import nodemailer from 'nodemailer';
import webpush from 'web-push';
import { berlinToUtc, dayIn, nowTime, plus } from '../dates';
import { adminClient } from '../supabase/server';
import { appUrl, env } from './http';
export const pushReady = () => !!(env('VAPID_PUBLIC_KEY') && env('VAPID_PRIVATE_KEY') && env('VAPID_SUBJECT')); export const mailReady = () => !!(env('SMTP_URL') && env('MAIL_FROM'));
export type Note = { user_id: string; category: string; title: string; body?: string | null; url?: string; dedupe_key: string };
/** Schreibt Mitteilungen; dedupe_key verhindert Doppelungen dauerhaft. */
export async function notify(n: Note[]) { if (!n.length) return; const { error } = await adminClient().from('notifications').upsert(n, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }); if (error) throw new Error(error.message); }
export function quietUntil(from: string | null, to: string | null, now = new Date()): Date | null {
  if (!from || !to || from.slice(0, 5) === to.slice(0, 5)) return null; const t = nowTime(now), a = from.slice(0, 5), b = to.slice(0, 5), day = dayIn(now), inside = a < b ? t >= a && t < b : t >= a || t < b; if (!inside) return null; return berlinToUtc(a > b && t >= a ? plus(day, 1) : day, b);
}
export async function deliver() {
  const db = adminClient(), now = new Date(), { data: due, error } = await db.from('notification_deliveries').select('id,attempts').eq('status', 'offen').lte('next_attempt_at', now.toISOString()).order('created_at').limit(100); if (error) throw new Error(error.message); let sent = 0;
  for (const d of due) {
    // Beanspruchen: ein paralleler Lauf sieht den Eintrag danach zehn Minuten lang nicht
    const { data: c } = await db.from('notification_deliveries').update({ next_attempt_at: new Date(+now + 600_000).toISOString(), attempts: d.attempts + 1 }).eq('id', d.id).eq('attempts', d.attempts).eq('status', 'offen').select('*, notifications(*)').maybeSingle(); if (!c) continue; const n = c.notifications, { data: p } = await db.from('user_preferences').select('*').eq('user_id', n.user_id).single();
    const end = (status: 'gesendet' | 'fehler' | 'uebersprungen' | 'offen', last_error: string | null = null, next?: Date, attempts?: number) => db.from('notification_deliveries').update({ status, last_error, ...(next ? { next_attempt_at: next.toISOString() } : {}), ...(attempts != null ? { attempts } : {}) }).eq('id', d.id); const ch = (p?.channels ?? {}) as Record<string, boolean>;
    if (n.read_at || !ch[c.channel] || (p?.notifications as Record<string, boolean>)?.[n.category] === false || (c.channel === 'push' ? !pushReady() : !mailReady())) { await end('uebersprungen'); continue; } const q = quietUntil(p!.quiet_from, p!.quiet_to, now); if (q) { await end('offen', null, q, d.attempts); continue; }
    try {
      if (c.channel === 'push') { const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', n.user_id); if (!subs?.length) { await end('uebersprungen', 'Kein Gerät angemeldet'); continue; } webpush.setVapidDetails(env('VAPID_SUBJECT')!, env('VAPID_PUBLIC_KEY')!, env('VAPID_PRIVATE_KEY')!); let ok = 0, err = ''; for (const s of subs) try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: n.title, body: n.body, url: n.url ?? '/', tag: n.dedupe_key }), { TTL: 43200, timeout: 10_000 }); ok++; } catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('id', s.id); else err = `Push ${code ?? 'nicht erreichbar'}`; } if (!ok && err) throw new Error(err); }
      else { const { data: u } = await db.auth.admin.getUserById(n.user_id); await nodemailer.createTransport(env('SMTP_URL')).sendMail({ from: env('MAIL_FROM'), to: u.user!.email, subject: n.title, text: `${n.body ?? ''}\n\n${appUrl()}${n.url ?? '/'}` }); }
      await end('gesendet'); sent++;
    } catch (e) { const last = d.attempts + 1 >= 5; await end(last ? 'fehler' : 'offen', e instanceof Error ? e.message.slice(0, 200) : 'unbekannt', new Date(Date.now() + 2 ** d.attempts * 300_000)); }
  } return sent;
}
