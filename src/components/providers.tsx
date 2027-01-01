'use client';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { get, set, del } from 'idb-keyval';
import { MotionConfig } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Tooltip } from 'radix-ui';
import { SessionProvider, type Session } from '@/lib/data/me';
import { flush, prefetchOffline, qc, setDefaults, setRealtime, startStore, type T } from '@/lib/data/store';
import { supabase } from '@/lib/supabase/client';

export function Providers({ session, children }: { session: Session; children: ReactNode }) {
  const [persister] = useState(() => { const k = `oura-cache:${session.userId}`; return { persistClient: (c: unknown) => set(k, c).catch(() => {}), restoreClient: () => get(k).catch(() => undefined), removeClient: () => del(k).catch(() => {}) }; });
  useEffect(() => {
    setDefaults({ owner_id: session.userId, household_id: session.household.id, visibility: 'shared' });
    void startStore(session.userId); const warm = setTimeout(prefetchOffline, 1500);
    const sb = supabase(); const waiting = new Set<string>(); let t: ReturnType<typeof setTimeout>;
    const ch = sb.channel('haushalt').on('postgres_changes', { event: '*', schema: 'public' }, (e) => {
      waiting.add(e.table); clearTimeout(t); t = setTimeout(() => { waiting.forEach((x) => qc.invalidateQueries({ queryKey: [x as T] })); waiting.clear(); }, 60);
    });
    sb.auth.getSession().then(({ data }) => { if (data.session) sb.realtime.setAuth(data.session.access_token); ch.subscribe((s) => setRealtime(s === 'SUBSCRIBED')); });
    const on = () => void flush(); window.addEventListener('online', on); document.addEventListener('visibilitychange', on);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then((r) => setTimeout(() => r.active?.postMessage('warm'), 4000)).catch(() => {});
    const msg = (e: MessageEvent) => { if (e.data === 'flush') on(); }; navigator.serviceWorker?.addEventListener('message', msg);
    return () => { clearTimeout(warm); window.removeEventListener('online', on); document.removeEventListener('visibilitychange', on); navigator.serviceWorker?.removeEventListener('message', msg); void sb.removeChannel(ch); };
  }, [session.userId, session.household.id]);
  return (
    <PersistQueryClientProvider client={qc} persistOptions={{ persister: persister as never, maxAge: 1000 * 60 * 60 * 24 * 14, buster: '1' }}>
      <SessionProvider value={session}>
        <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
          <Tooltip.Provider delayDuration={300}>{children}</Tooltip.Provider>
        </MotionConfig>
        <Toaster position="top-center" offset={{ top: 'max(1rem, env(safe-area-inset-top))' }} toastOptions={{ classNames: { toast: '!rounded-2xl !border-0 !bg-night !text-[#faf9f6] !shadow-pop !font-sans', description: '!text-[#faf9f6]/70', actionButton: '!rounded-full !bg-[#faf9f6] !text-night !px-3 !h-8 !font-semibold' } }} />
      </SessionProvider>
    </PersistQueryClientProvider>
  );
}
