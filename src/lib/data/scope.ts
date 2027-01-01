'use client';
import { useSyncExternalStore } from 'react';
export type Scope = 'alle' | 'privat' | 'gemeinsam';
let v: Scope = 'alle'; const l = new Set<() => void>();
export const setScope = (s: Scope) => { v = s; l.forEach((f) => f()); };
export const useScope = () => useSyncExternalStore((f) => { l.add(f); return () => l.delete(f); }, () => v, () => 'alle' as Scope);
