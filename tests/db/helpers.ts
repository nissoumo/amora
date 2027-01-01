import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import type { Database } from '@/lib/database.types';
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, opts);
export const anon = () => createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts);
export const PW = 'Sicheres-Passwort-2027';
export async function person(email: string, name: string) {
  const list = await admin.auth.admin.listUsers();
  let id = list.data.users.find((u) => u.email === email)?.id;
  if (!id) {
    const r = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
    if (r.error) throw r.error; id = r.data.user.id;
    for (const q of [admin.from('profiles').insert({ id, first_name: name, accent: name === 'Anis' ? 'ocean' : 'rose' }), admin.from('user_preferences').insert({ user_id: id })]) { const { error } = await q; if (error) throw error; }
  }
  const c = anon(); const s = await c.auth.signInWithPassword({ email, password: PW }); if (s.error) throw s.error;
  return { id: id!, c };
}
export async function couple() {
  const anis = await person('anis@oura.test', 'Anis');
  let { data: h } = await admin.from('households').select('id').maybeSingle();
  if (!h) { const r = await admin.rpc('create_household', { p_user: anis.id, p_name: 'Zuhause' }); if (r.error) throw r.error; h = { id: r.data as string }; }
  const melina = await person('melina@oura.test', 'Melina');
  await admin.from('household_members').upsert({ household_id: h!.id, user_id: melina.id }, { onConflict: 'household_id,user_id', ignoreDuplicates: true });
  return { anis, melina, household: h!.id };
}
