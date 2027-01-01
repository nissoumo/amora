import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import type { Database } from '../database.types';

/** Client mit der Sitzung der angemeldeten Person. Alle Zugriffe unterliegen Row Level Security. */
export async function userClient() {
  const store = await cookies();
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => store.getAll(), setAll: (l) => { try { l.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* in Server Components nicht erlaubt; proxy.ts erneuert */ } } },
  });
}
/** Service-Rolle: umgeht RLS. Nur für Einladung, Automationen, Tokens, Zustellung und Kostenzählung. */
export const adminClient = () => createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
