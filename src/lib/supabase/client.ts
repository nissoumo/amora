import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '../database.types';
let c: ReturnType<typeof createBrowserClient<Database>> | undefined;
export const supabase = () => (c ??= createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!));
