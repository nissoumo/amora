import { z } from 'zod';
import { body, clientKey, env, HttpError, limit, route, safeEqual } from '@/lib/server/http';
import { adminClient } from '@/lib/supabase/server';
import { createAccount, Person } from '@/lib/server/accounts';
/** Einmalige Ersteinrichtung mit SETUP_TOKEN; danach dauerhaft gesperrt, weil der Haushalt existiert. */
export const POST = route(async (req) => {
  await limit(`setup:${clientKey(req)}`, 10, 3600); const b = await body(req, Person.extend({ token: z.string(), household: z.string().min(1).max(80) }));
  if (!env('SETUP_TOKEN') || !safeEqual(b.token, env('SETUP_TOKEN')!)) throw new HttpError(403, 'Der Einrichtungscode stimmt nicht.');
  const db = adminClient(); const { count } = await db.from('households').select('id', { count: 'exact', head: true }); if (count) throw new HttpError(409, 'AMORA ist bereits eingerichtet.');
  const id = await createAccount(b, 'ocean'); const r = await db.rpc('create_household', { p_user: id, p_name: b.household });
  if (r.error) { await db.auth.admin.deleteUser(id); throw new Error(r.error.message); }
});
