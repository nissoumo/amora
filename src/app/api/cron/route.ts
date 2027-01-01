import { env, HttpError, route, safeEqual } from '@/lib/server/http';
import { tick } from '@/lib/server/automations';
export const maxDuration = 300;
/** Wird alle fünf Minuten von Supabase (pg_cron) aufgerufen und weckt dabei die App bei Hostinger. */
export const POST = route(async (req) => { const s = env('CRON_SECRET'); if (!s || !safeEqual(req.headers.get('authorization') ?? '', `Bearer ${s}`)) throw new HttpError(401, 'Nicht erlaubt.'); return tick(); });
