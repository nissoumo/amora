import crypto from 'node:crypto';
import { clientKey, env, HttpError, limit, requireUser, route, appUrl, safeEqual } from '@/lib/server/http';
import { adminClient } from '@/lib/supabase/server';
import { toIcs } from '@/lib/domain/calendar';
const sig = (h: string) => crypto.createHmac('sha256', env('TOKEN_ENCRYPTION_KEY') ?? '').update(`kalender:${h}`).digest('base64url').slice(0, 40);
/** /api/calendar/link liefert die Abo-Adresse; /api/calendar/<haushalt>.<signatur> den Kalender. Nur gemeinsame Termine. */
export const GET = route(async (req, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params; if (!env('TOKEN_ENCRYPTION_KEY')) throw new HttpError(503, 'TOKEN_ENCRYPTION_KEY fehlt.'); if (token === 'link') { const u = await requireUser(); return { url: `${appUrl()}/api/calendar/${u.householdId}.${sig(u.householdId)}` }; }
  await limit(`ics:${clientKey(req)}`, 120, 3600); const [h, s] = token.split('.'); if (!h || !s || !safeEqual(s, sig(h))) throw new HttpError(404, 'Nicht gefunden.');
  const db = adminClient(), [e, r] = await Promise.all([db.from('calendar_events').select('*').eq('household_id', h).eq('visibility', 'shared'), db.from('recurring_rules').select('*').eq('household_id', h)]); if (e.error || r.error) throw new Error('Kalender nicht lesbar'); return new Response(toIcs(e.data, new Map(r.data.map((x) => [x.id, x]))), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900' } });
});
