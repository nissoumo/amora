import { Landscape } from '@/components/landscape';
import { Circles } from '@/components/ui';
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-dvh md:grid-cols-[1.15fr_1fr]"><div className="relative h-[34dvh] overflow-hidden md:h-auto"><Landscape className="absolute inset-0 size-full" /><p className="display absolute bottom-6 left-6 max-w-md text-[44px] text-white md:bottom-14 md:left-14 md:text-[76px]">Unser Leben, an einem Ort.</p></div><main className="grid place-items-center px-6 py-10"><div className="w-full max-w-sm"><div className="mb-8 flex items-center gap-2.5"><Circles size={24} /><span className="display text-3xl">AMORA</span></div>{children}</div></main></div>;
}
