import { aiReady, models, spending } from '@/lib/server/ai';
import { env, requireUser, route } from '@/lib/server/http';
import { msReady } from '@/lib/server/microsoft';
import { mailReady, pushReady } from '@/lib/server/notify';
export const GET = route(async () => { const u = await requireUser(), s = await spending(u.householdId); return { openai: aiReady(), microsoft: msReady(), push: pushReady(), email: mailReady(), vapid: pushReady() ? env('VAPID_PUBLIC_KEY') : null, ...s, models: models() }; });
