'use client';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, CloudOff, Ellipsis, Lock, Plus, X, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { Dialog, DropdownMenu, Switch as RSwitch, Tooltip } from 'radix-ui';
import { forwardRef, useId, type ComponentProps, type ReactNode } from 'react';
import { cn, haptic } from '@/lib/utils';

const button = cva('inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background,transform,opacity] active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none', {
  variants: {
    variant: { primary: 'bg-primary text-on-primary hover:opacity-90', soft: 'bg-sunken text-ink hover:bg-line', ghost: 'text-ink hover:bg-sunken', outline: 'border border-line bg-surface hover:bg-sunken', danger: 'bg-bad text-bg', glass: 'bg-white/16 text-white backdrop-blur-md hover:bg-white/25', light: 'bg-[#faf9f6] text-night hover:bg-white' },
    size: { sm: 'h-9 px-4 text-[13px]', md: 'h-11 px-5 text-sm', lg: 'h-13 px-7 text-base', icon: 'size-11 shrink-0', iconSm: 'size-9 shrink-0' },
  }, defaultVariants: { variant: 'primary', size: 'md' },
});
export const Button = forwardRef<HTMLButtonElement, ComponentProps<'button'> & VariantProps<typeof button> & { busy?: boolean }>(function Button({ className, variant, size, busy, children, ...p }, ref) {
  return <button ref={ref} type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={cn(button({ variant, size }), className)}>{busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}{children}</button>;
});
export const buttonClass = button;

const ctl = 'w-full min-w-0 rounded-ctl bg-sunken px-4 text-ink outline-none transition-shadow placeholder:text-muted focus:shadow-[inset_0_0_0_2px_var(--primary)]';
export const Input = forwardRef<HTMLInputElement, ComponentProps<'input'>>(function Input({ className, ...p }, r) { return <input ref={r} {...p} className={cn(ctl, 'h-12', className)} />; });
export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<'textarea'>>(function Textarea({ className, ...p }, r) { return <textarea ref={r} rows={3} {...p} className={cn(ctl, 'py-3', className)} />; });
export const Select = forwardRef<HTMLSelectElement, ComponentProps<'select'>>(function Select({ className, ...p }, r) { return <select ref={r} {...p} className={cn(ctl, 'chevron h-12 appearance-none pr-10', className)} />; });
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return <div className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5', className)}><label htmlFor={id} className="text-[13px] font-semibold">{label}</label>{children(id)}{error ? <p role="alert" className="text-[13px] text-bad">{error}</p> : hint && <p className="text-[13px] text-muted">{hint}</p>}</div>;
}
export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return <div className="flex min-h-12 items-center justify-between gap-4 py-1.5"><label htmlFor={id} className="text-sm font-medium">{label}{hint && <span className="block text-[13px] font-normal text-muted">{hint}</span>}</label>
    <RSwitch.Root id={id} checked={checked} onCheckedChange={onChange} className="relative h-7 w-12 shrink-0 rounded-full bg-muted/40 transition-colors data-[state=checked]:bg-primary"><RSwitch.Thumb className="block size-5.5 translate-x-[3px] rounded-full bg-surface shadow transition-transform data-[state=checked]:translate-x-[23px]" /></RSwitch.Root></div>;
}
/** Abhaken: das Häkchen zeichnet sich, der Ring gibt kurz nach. */
export function Tick({ checked, onChange, label, size = 24, tone = 'var(--primary)' }: { checked: boolean; onChange: (v: boolean) => void; label: string; size?: number; tone?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={(e) => { e.stopPropagation(); haptic(checked ? 5 : 12); onChange(!checked); }} className="-m-2.5 grid shrink-0 place-items-center rounded-full p-2.5">
      <motion.span animate={{ scale: checked ? [1, 0.82, 1.08, 1] : 1 }} transition={{ duration: 0.32 }} style={{ width: size, height: size, borderColor: checked ? tone : undefined, background: checked ? tone : undefined }} className="grid place-items-center rounded-full border-[1.75px] border-muted/60">
        <svg viewBox="0 0 24 24" width={size * 0.66} fill="none" stroke="var(--surface)" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5 10 17 19 7.5" initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: 0.22 }} /></svg>
      </motion.span>
    </button>
  );
}
export function Segmented<V extends string>({ value, onChange, options, label, className }: { value: V; onChange: (v: V) => void; options: [V, string][]; label: string; className?: string }) {
  const id = useId();
  return <div role="radiogroup" aria-label={label} className={cn('no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full bg-sunken p-1', className)}>{options.map(([v, l]) => (
    <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} className={cn('relative h-9 flex-1 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap', v === value ? 'text-ink' : 'text-muted hover:text-ink')}>
      {v === value && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-surface shadow-card" />}<span className="relative">{l}</span></button>))}</div>;
}
export function Chips<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: [V, string, number?][]; label: string }) {
  return <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0">{options.map(([v, l, n]) => <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)} className={cn('h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold transition-colors', v === value ? 'bg-primary text-on-primary' : 'bg-surface text-muted shadow-card hover:text-ink')}>{l}{!!n && <span className="num ml-1.5 opacity-70">{n}</span>}</button>)}</div>;
}
/** Bottom Sheet am Telefon, Dialog am Schreibtisch */
export function Sheet({ open, onOpenChange, title, description, children, wide }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-night/45 backdrop-blur-[2px] transition-opacity starting:opacity-0" />
        <Dialog.Content {...(description ? {} : { 'aria-describedby': undefined })} className={cn('fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[28px] bg-surface shadow-pop outline-none transition-[translate,opacity] duration-300 ease-out starting:translate-y-16 starting:opacity-0 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:max-h-[86dvh] md:w-full md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[28px] md:starting:-translate-y-[46%]', wide ? 'md:max-w-3xl' : 'md:max-w-lg')}>
          <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line md:hidden" />
          <header className="flex items-start justify-between gap-4 px-6 pt-4 pb-3 md:pt-6"><div><Dialog.Title className="display text-[28px]">{title}</Dialog.Title>{description && <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>}</div>
            <Dialog.Close asChild><Button variant="soft" size="iconSm" aria-label="Schließen"><X size={18} /></Button></Dialog.Close></header>
          <div className="overflow-y-auto overscroll-contain px-6 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type MenuItem = { label: string; icon?: LucideIcon; onSelect: () => void; danger?: boolean } | null | false | '' | undefined;
export function Menu({ items, label = 'Weitere Aktionen', trigger }: { items: MenuItem[]; label?: string; trigger?: ReactNode }) {
  return <DropdownMenu.Root><DropdownMenu.Trigger asChild>{trigger ?? <Button variant="ghost" size="iconSm" aria-label={label}><Ellipsis size={18} /></Button>}</DropdownMenu.Trigger>
    <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className="z-60 min-w-52 rounded-2xl bg-surface p-1.5 shadow-pop ring-1 ring-line">{items.filter((x): x is Exclude<MenuItem, null | false | '' | undefined> => !!x).map((i) => <DropdownMenu.Item key={i.label} onSelect={i.onSelect} className={cn('flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none data-highlighted:bg-sunken', i.danger && 'text-bad')}>{i.icon && <i.icon size={17} />}{i.label}</DropdownMenu.Item>)}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>;
}
export const Tip = ({ label, children, side = 'right' }: { label: string; children: ReactNode; side?: 'right' | 'top' }) => <Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content side={side} sideOffset={8} className="z-60 rounded-lg bg-night px-2.5 py-1.5 text-xs font-medium text-white">{label}</Tooltip.Content></Tooltip.Portal></Tooltip.Root>;

export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn('animate-shimmer rounded-card bg-sunken', className)} />;
/** Zwei Kreise, die sich überlappen: das wiederkehrende Zeichen von AMORA. */
export const Circles = ({ size = 28, className }: { size?: number; className?: string }) => <svg aria-hidden viewBox="0 0 44 28" width={(size * 44) / 28} height={size} className={className}><circle cx="14" cy="14" r="13" fill="var(--ocean)" /><circle cx="30" cy="14" r="13" fill="var(--rose)" /><path d="M22 3.75a13 13 0 0 1 0 20.5 13 13 0 0 1 0-20.5Z" fill="var(--forest-mark,#193d36)" /></svg>;
export function Empty({ title, text, action, onAction, children }: { title: string; text: string; action?: string; onAction?: () => void; children?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-14 text-center"><Circles size={34} className="mb-5" /><h3 className="display text-2xl">{title}</h3><p className="mt-2 max-w-sm text-sm text-muted">{text}</p>{action && <Button className="mt-5" onClick={onAction}><Plus size={17} />{action}</Button>}{children}</div>;
}
export const ErrorState = ({ error, retry }: { error: Error; retry: () => void }) => <div role="alert" className="flex flex-col items-center px-6 py-14 text-center"><CloudOff className="mb-4 text-muted" size={30} /><h3 className="display text-2xl">Das hat nicht geladen</h3><p className="mt-2 max-w-sm text-sm text-muted">{typeof navigator !== 'undefined' && !navigator.onLine ? 'Du bist offline. Sobald die Verbindung zurück ist, geht es weiter.' : error.message}</p><Button variant="soft" className="mt-5" onClick={retry}>Erneut versuchen</Button></div>;
/** Lade-, Fehler- und Leerzustand an einer Stelle */
export function States({ q, empty, children, skeleton }: { q: { loading: boolean; error: Error | null; retry: () => void; rows: unknown[] } | { loading: boolean; error: Error | null; retry: () => void; rows: unknown[] }[]; empty?: ReactNode; children: ReactNode; skeleton?: ReactNode }) {
  const a = Array.isArray(q) ? q : [q]; const e = a.find((x) => x.error);
  if (e?.error) return <ErrorState error={e.error} retry={() => a.forEach((x) => x.retry())} />;
  if (a.some((x) => x.loading)) return <div role="status" aria-label="Wird geladen">{skeleton ?? <div className="grid gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-18" />)}</div>}</div>;
  if (empty && a[0].rows.length === 0) return <>{empty}</>;
  return <>{children}</>;
}
export function Ring({ value, size = 72, stroke = 8, color = 'var(--primary)', track = 'var(--sunken)', children, label }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2, v = Math.max(0, Math.min(1, value));
  return <div role="img" aria-label={`${label}: ${Math.round(v * 100)} %`} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
    <svg width={size} height={size} className="absolute inset-0 -rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} /><motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap={v * 2 * Math.PI * r < stroke * 2 ? 'butt' : 'round'} initial={{ pathLength: 0 }} animate={{ pathLength: v }} opacity={v ? 1 : 0} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} /></svg>{children}</div>;
}
export const Bar = ({ value, color = 'var(--primary)', label }: { value: number; color?: string; label: string }) => <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, value) * 100)} className="h-2 overflow-hidden rounded-full bg-sunken"><motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} /></div>;
export const Tag = ({ children, tone = 'sunken' }: { children: ReactNode; tone?: 'sunken' | 'sage-soft' | 'rose-soft' | 'ocean-soft' | 'champagne-soft' }) => <span className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold" style={{ background: `var(--${tone})` }}>{children}</span>;
export const PrivateMark = ({ v }: { v: string }) => (v === 'private' ? <span title="Privat" className="inline-flex text-muted"><Lock size={13} aria-label="Privat" /></span> : null);
export function Avatar({ p, size = 36 }: { p: { first_name: string; accent: string; avatar_path: string | null }; size?: number }) {
  return p.avatar_path ? <img src={`/api/asset?path=${encodeURIComponent(p.avatar_path)}`} alt={p.first_name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span aria-label={p.first_name} role="img" className="grid shrink-0 place-items-center rounded-full font-bold text-night" style={{ width: size, height: size, fontSize: size * 0.4, background: `var(--${p.accent})` }}>{p.first_name[0]}</span>;
}
export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-8"><div><h1 className="display text-[42px] md:text-[56px]">{title}</h1>{sub && <p className="mt-2 max-w-xl text-muted">{sub}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</header>;
}
export const Section = ({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) => <section className={cn('mt-10', className)}><div className="mb-4 flex min-h-9 items-center justify-between gap-4"><h2 className="display text-[28px]">{title}</h2>{action}</div>{children}</section>;
export { Check };
