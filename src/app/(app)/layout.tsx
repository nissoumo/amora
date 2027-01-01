import { redirect } from 'next/navigation';
import { Providers } from '@/components/providers';
import { Shell } from '@/components/shell';
import { userClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sb = await userClient(); const { data } = await sb.auth.getUser(); if (!data.user) redirect('/login');
  const [{ data: profiles }, { data: household }] = await Promise.all([sb.from('profiles').select('*'), sb.from('households').select('*').maybeSingle()]);
  if (!profiles?.length || !household) return <main className="grid min-h-dvh place-items-center p-8 text-center"><div><h1 className="display text-4xl">Noch kein Zuhause</h1><p className="mt-2 text-muted">Dein Konto gehört zu keinem Haushalt. Öffne deinen Einladungslink.</p></div></main>;
  return <Providers session={{ userId: data.user.id, email: data.user.email ?? '', profiles, household }}><Shell>{children}</Shell></Providers>;
}
