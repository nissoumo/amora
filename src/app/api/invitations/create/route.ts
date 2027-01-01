import crypto from 'node:crypto';
import { z } from 'zod';
import { appUrl, body, HttpError, limit, requireUser, route, sha256 } from '@/lib/server/http';
export const POST = route(async (req) => {
  const u = await requireUser(); await limit(`invite:${u.userId}`, 10, 3600); const { email } = await body(req, z.object({ email: z.email('Bitte gib eine gültige E-Mail-Adresse ein.') }));
  const { count } = await u.admin.from('household_members').select('user_id', { count: 'exact', head: true }).eq('household_id', u.householdId); if ((count ?? 0) >= 2) throw new HttpError(409, 'Euer Haushalt ist bereits vollständig.');
  await u.admin.from('household_invitations').delete().eq('household_id', u.householdId).is('accepted_at', null); // nur die neueste Einladung gilt
  const token = crypto.randomBytes(32).toString('base64url'); const { error } = await u.admin.from('household_invitations').insert({ household_id: u.householdId, email: email.toLowerCase(), token_hash: sha256(token), created_by: u.userId }); if (error) throw new Error(error.message);
  await u.admin.from('audit_logs').insert({ household_id: u.householdId, actor_id: u.userId, action: 'eingeladen' });
  return { link: `${appUrl()}/einladung/${token}` };
});
