'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
let fire: (t: string, s?: string) => void = () => {};
/** Ruhige Feier: Zwei Kreise finden zueinander. */
export const celebrate = (title: string, sub?: string) => fire(title, sub);
export function Celebration() {
  const [s, set] = useState<{ t: string; s?: string } | null>(null), r = useReducedMotion(); useEffect(() => { fire = (t, s) => set({ t, s }); return () => { fire = () => {}; }; }, []); useEffect(() => { if (!s) return; const t = setTimeout(() => set(null), 3600); return () => clearTimeout(t); }, [s]);
  return <AnimatePresence>{s && <motion.button type="button" aria-label="Schließen" onClick={() => set(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-70 grid place-items-center overflow-hidden bg-forest text-[#faf9f6]"><div className="relative text-center"><div aria-hidden className="relative mx-auto h-44 w-72">{[['var(--color-ocean)', -140, 20], ['var(--color-rose)', 140, 100]].map(([c, x, l]) => <motion.span key={String(c)} className="absolute top-0 size-44 rounded-full mix-blend-screen" style={{ background: String(c), left: Number(l) }} initial={{ x: r ? 0 : Number(x), opacity: 0 }} animate={{ x: 0, opacity: 0.85 }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} />)}</div><motion.div role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}><p className="display mt-8 px-6 text-[48px] md:text-[72px]">{s.t}</p>{s.s && <p className="mt-3 text-lg text-white/85">{s.s}</p>}</motion.div></div></motion.button>}</AnimatePresence>;
}
