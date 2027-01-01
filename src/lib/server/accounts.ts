import 'server-only';
import { z } from 'zod';
import { adminClient } from '../supabase/server';
import { HttpError } from './http';
export const Person = z.object({ first_name: z.string().trim().min(1, 'Bitte gib deinen Vornamen ein.').max(60), email: z.email('Bitte gib eine gültige E-Mail-Adresse ein.'), password: z.string().min(10, 'Das Passwort braucht mindestens 10 Zeichen.').max(72) });
export async function createAccount(p: z.infer<typeof Person>, accent: 'ocean' | 'rose') {
  const db = adminClient(); const r = await db.auth.admin.createUser({ email: p.email, password: p.password, email_confirm: true });
  if (r.error) throw new HttpError(400, /already|exists/i.test(r.error.message) ? 'Für diese E-Mail-Adresse gibt es schon ein Konto.' : 'Das Konto konnte nicht angelegt werden.');
  const id = r.data.user.id; const a = await db.from('profiles').insert({ id, first_name: p.first_name, accent }); const b = a.error ? a : await db.from('user_preferences').insert({ user_id: id });
  if (b.error) { await db.auth.admin.deleteUser(id); throw new Error(b.error.message); } return id;
}
