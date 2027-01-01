import { z } from 'zod';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
import { deliver, notify, pushReady } from '@/lib/server/notify';
const ok = (u: string) => { const h = new URL(u); return h.protocol === 'https:' && /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)$/.test(h.hostname); };
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`push:${u.userId}`, 20, 3600); if (!pushReady()) throw new HttpError(503, 'Push ist auf dem Server noch nicht eingerichtet (VAPID-Schlüssel fehlen).'); const b = await body(req, z.object({ endpoint: z.url().refine(ok, 'Unbekannter Push-Dienst.'), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }), device: z.string().max(120) }));
  await u.admin.from('push_subscriptions').delete().eq('endpoint', b.endpoint); const { error } = await u.sb.from('push_subscriptions').insert({ endpoint: b.endpoint, p256dh: b.keys.p256dh, auth: b.keys.auth, device: b.device, user_id: u.userId }); if (error) throw new Error(error.message);
  await notify([{ user_id: u.userId, category: 'system', title: 'Mitteilungen sind an', body: 'Ab jetzt erinnert dich AMORA auf diesem Gerät.', url: '/mitteilungen', dedupe_key: `push:${Date.now()}` }]); await deliver();
});
export const DELETE = route(async (req) => { const u = await requireUser(), { endpoint } = await body(req, z.object({ endpoint: z.url() })); await u.sb.from('push_subscriptions').delete().eq('endpoint', endpoint); });
