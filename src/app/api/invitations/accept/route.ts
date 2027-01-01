import { z } from 'zod';
import { body, clientKey, HttpError, limit, route, sha256 } from '@/lib/server/http';
import { adminClient } from '@/lib/supabase/server';
import { createAccount, Person } from '@/lib/server/accounts';
export const POST = route(async (req) => {
  await limit(`accept:${clientKey(req)}`, 10, 3600); const b = await body(req, Person.extend({ token: z.string().min(20).max(100) })); const db = adminClient();
  // Atomar einlösen: gleichzeitige Aufrufe können den Link nicht doppelt verwenden
  const { data: inv } = await db.from('household_invitations').update({ accepted_at: new Date().toISOString() }).eq('token_hash', sha256(b.token)).eq('email', b.email.toLowerCase()).is('accepted_at', null).gt('expires_at', new Date().toISOString()).select().maybeSingle();
  if (!inv) throw new HttpError(403, 'Die Einladung ist ungültig, abgelaufen oder für eine andere E-Mail-Adresse bestimmt.');
  const release = () => db.from('household_invitations').update({ accepted_at: null }).eq('id', inv.id);
  let id: string; try { id = await createAccount(b, 'rose'); } catch (e) { await release(); throw e; }
  const r = await db.from('household_members').insert({ household_id: inv.household_id, user_id: id }); if (r.error) { await db.auth.admin.deleteUser(id); await release(); throw new HttpError(409, 'Dieser Haushalt ist bereits vollständig.'); }
});
