'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Row } from '../database.types';
import { useRows } from './store';
export type Session = { userId: string; email: string; profiles: Row<'profiles'>[]; household: Row<'households'> };
const Ctx = createContext<Session | null>(null);
export const SessionProvider = ({ value, children }: { value: Session; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export function useMe() {
  const s = useContext(Ctx); if (!s) throw new Error('SessionProvider fehlt');
  const p = useRows('profiles').rows, h = useRows('households').rows; const profiles = p.length ? p : s.profiles;
  const me = profiles.find((x) => x.id === s.userId) ?? s.profiles[0], partner = profiles.find((x) => x.id !== s.userId) ?? null;
  const people = [...profiles].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const nameOf = (id: string | null | undefined) => (id ? profiles.find((x) => x.id === id)?.first_name ?? 'Unbekannt' : people.length > 1 ? 'Beide' : me.first_name);
  const colorOf = (id: string | null | undefined) => (id ? profiles.find((x) => x.id === id)?.accent ?? 'sage' : 'sage');
  return { userId: s.userId, email: s.email, me, partner, people, household: h[0] ?? s.household, nameOf, colorOf, names: people.map((x) => x.first_name).join(' & ') };
}
