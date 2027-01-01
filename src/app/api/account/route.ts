import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { body, HttpError, limit, requireUser, route } from '@/lib/server/http';
/** Konto löschen: Passwort nötig. Privates wird gelöscht, Gemeinsames bleibt bei der anderen Person. */
export const DELETE = route(async (req) => {
  const u = await requireUser(); await limit(`delete:${u.userId}`, 5, 3600); const { password } = await body(req, z.object({ password: z.string().min(1, 'Bitte gib dein Passwort ein.') }));
  const check = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } }); if ((await check.auth.signInWithPassword({ email: u.email, password })).error) throw new HttpError(403, 'Das Passwort stimmt nicht.');
  // private Dateien entfernen; gemeinsame Bilder bleiben, solange die andere Person sie nutzt
  const drop = async (dir: string) => { for (;;) { const { data } = await u.admin.storage.from('assets').list(dir, { limit: 100 }); if (!data?.length) return; const r = await u.admin.storage.from('assets').remove(data.map((f) => `${dir}/${f.name}`)); if (r.error) return; } }; await drop(`${u.householdId}/${u.userId}/private`).catch(() => {});
  const { count } = await u.admin.from('household_members').select('user_id', { count: 'exact', head: true }).eq('household_id', u.householdId); if (count === 1) await drop(`${u.householdId}/${u.userId}/shared`).catch(() => {});
  const r = await u.admin.rpc('release_account', { p_user: u.userId }); if (r.error) throw new Error(r.error.message); const d = await u.admin.auth.admin.deleteUser(u.userId); if (d.error) throw new Error(d.error.message);
});
