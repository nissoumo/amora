/** Gezeichnete Landschaft für die Zeit, bevor es ein eigenes Foto gibt: zwei Himmelskörper, die sich berühren. */
const skies = { morgen: ['#c9d9d8', '#f0dfd0', '#fbeedd', '#e9c9c4', '#8fb7cf'], tag: ['#a9c8d8', '#cfe0e2', '#eef0e6', '#e7d7b5', '#faf9f6'], abend: ['#52707f', '#b98f88', '#ecc3a6', '#e9c9c4', '#e7d7b5'], nacht: ['#0d1c1f', '#1b3436', '#35534f', '#e7d7b5', '#8fb7cf'] };
export type Phase = keyof typeof skies;
export const phaseOf = (h: number): Phase => (h < 5 || h >= 21 ? 'nacht' : h < 11 ? 'morgen' : h < 17 ? 'tag' : 'abend');
export function Landscape({ phase = 'morgen', className }: { phase?: Phase; className?: string }) {
  const [a, b, c, s1, s2] = skies[phase], n = phase === 'nacht', y = phase === 'tag' ? 220 : 330;
  return <svg aria-hidden viewBox="0 0 1440 800" preserveAspectRatio="xMidYMax slice" className={className}>
    <defs><linearGradient id={`h-${phase}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
    <rect width="1440" height="800" fill={`url(#h-${phase})`} /><circle cx="985" cy={y} r="92" fill={s1} /><circle cx="1090" cy={y + 14} r="92" fill={s2} opacity=".82" />
    <path d="M0 520c180-70 300-96 470-58s300 20 470-44 330-56 500 2v380H0Z" fill={n ? '#274743' : '#9db9ab'} /><path d="M0 590c210-60 380-30 560 4s330-38 520-66 250-14 360 10v262H0Z" fill={n ? '#1c3835' : '#6f9484'} /><path d="M0 660c240-52 400 18 640 14s420-84 800-50v176H0Z" fill={n ? '#142b29' : '#3d6659'} /><path d="M0 742c300-40 520 10 760 4s440-44 680-22v76H0Z" fill={n ? '#0d1f1d' : '#193d36'} />
  </svg>;
}
