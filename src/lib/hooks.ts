'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
/** Bildschirm anlassen, solange die Ansicht offen ist. Ohne Unterstützung passiert nichts. */
export function useWakeLock(on: boolean) { useEffect(() => { if (!on || !('wakeLock' in navigator)) return; let l: WakeLockSentinel | null = null, off = false; const get = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((x) => { if (off) void x.release(); else l = x; }).catch(() => {}); }; get(); document.addEventListener('visibilitychange', get); return () => { off = true; document.removeEventListener('visibilitychange', get); void l?.release(); }; }, [on]); }
/** Countdown gegen die Uhr gerechnet, damit er im Hintergrund nicht nachgeht */
export function useTimer(onDone?: () => void) {
  const [end, setEnd] = useState<number | null>(null), [left, setLeft] = useState(0), cb = useRef(onDone); cb.current = onDone;
  useEffect(() => { if (end == null) return; const f = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(s); if (!s) { setEnd(null); beep(); cb.current?.(); } }; f(); const t = setInterval(f, 250); return () => clearInterval(t); }, [end]);
  return { left, running: end != null, start: useCallback((s: number) => { setLeft(s); setEnd(Date.now() + s * 1000); }, []), stop: useCallback(() => { setEnd(null); setLeft(0); }, []), add: (s: number) => setEnd((e) => (e ?? Date.now()) + s * 1000) };
}
function beep() { try { navigator.vibrate?.([120, 80, 120]); const a = new AudioContext(), g = a.createGain(); g.connect(a.destination); g.gain.value = 0.15; [0, 0.25, 0.5].forEach((t) => { const o = a.createOscillator(); o.frequency.value = 660; o.connect(g); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.14); }); setTimeout(() => a.close(), 1200); } catch { /* Ton gesperrt */ } }
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
