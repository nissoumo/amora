'use client';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, Bell, CalendarDays, ChefHat, ChevronsLeft, CookingPot, Dumbbell, Heart, House, Images, ListTodo, Map as MapIcon, Menu as MenuIcon, Plus, Refrigerator, Search, Settings, ShoppingBasket, Sparkles, Target, Wallet, WifiOff, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useMe } from '@/lib/data/me';
import { setScope, useScope, type Scope } from '@/lib/data/scope';
import { useRows, useSync } from '@/lib/data/store';
import { cn, haptic } from '@/lib/utils';
import { EditorHost, useEditor } from './editors';
import { Celebration } from './celebrate';
import { GoalWatcher } from './goals/home';
import { QuickHost, useQuick } from './goals/quick';
import { GlobalSearch } from './search';
import { Avatar, Button, Circles, Segmented, Sheet, Tip } from './ui';

export const NAV: [string, string, LucideIcon][] = [['/', 'Übersicht', House], ['/aufgaben', 'Aufgaben', ListTodo], ['/kalender', 'Kalender', CalendarDays], ['/ziele', 'Ziele', Target], ['/einkauf', 'Einkaufsliste', ShoppingBasket], ['/vorrat', 'Vorrat', Refrigerator], ['/rezepte', 'Rezepte', ChefHat], ['/meal-prep', 'Meal Prep', CookingPot], ['/fitness', 'Fitness', Dumbbell], ['/reisen', 'Reisen', MapIcon], ['/wuensche', 'Wünsche', Heart], ['/erinnerungen', 'Erinnerungen', Images], ['/finanzen', 'Finanzen', Wallet], ['/assistent', 'KI-Assistent', Sparkles], ['/einstellungen', 'Einstellungen', Settings]];
const active = (p: string, h: string) => (h === '/' ? p === '/' : p.startsWith(h));

export function Shell({ children }: { children: ReactNode }) { return <EditorHost><QuickHost><Frame>{children}</Frame><GoalWatcher /><Celebration /></QuickHost></EditorHost>; }
function Frame({ children }: { children: ReactNode }) {
  const path = usePathname(), [small, setSmall] = useState(false), [create, setCreate] = useState(false), [more, setMore] = useState(false), [search, setSearch] = useState(false);
  const { people } = useMe(), scope = useScope(), sync = useSync(); const unread = useRows('notifications').rows.filter((n) => !n.read_at).length, theme = useRows('user_preferences').rows[0]?.theme ?? 'system';
  const [online, setOnline] = useState(true);
  useEffect(() => { setSmall(localStorage.getItem('oura-sidebar') ? localStorage.getItem('oura-sidebar') === '1' : innerWidth < 1100); setOnline(navigator.onLine); const f = () => setOnline(navigator.onLine); window.addEventListener('online', f); window.addEventListener('offline', f); const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setSearch(true); } }; window.addEventListener('keydown', k); return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); window.removeEventListener('keydown', k); }; }, []);
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: dark)'); const f = () => { const t = theme === 'system' ? (m.matches ? 'dark' : 'light') : theme; document.documentElement.dataset.theme = t; try { localStorage.setItem('oura-theme', theme); } catch { /* privat */ } }; f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [theme]);
  useEffect(() => { setMore(false); }, [path]);
  const full = /\/(kochen|live|sonntag|markt|rueckblick\/\d+)$/.test(path); const home = path === '/' || /^\/reisen\/./.test(path) || (/^\/ziele(\/[0-9a-f-]{36})?$/.test(path));
  const toggle = () => setSmall((s) => { localStorage.setItem('oura-sidebar', s ? '0' : '1'); return !s; });
  if (full) return <main id="inhalt" className="min-h-dvh">{children}</main>;
  return (
    <div className="md:flex">
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-on-primary">Zum Inhalt</a>
      <aside className={cn('sticky top-0 hidden h-dvh shrink-0 flex-col px-3 py-5 transition-[width] duration-300 md:flex', small ? 'w-[76px]' : 'w-[248px]')}>
        <div className="mb-5 flex items-center justify-between px-2"><Link href="/" className="flex items-center gap-2.5" aria-label="AMORA, zur Übersicht"><Circles size={22} />{!small && <span className="display text-[26px]">AMORA</span>}</Link>{!small && <Button variant="ghost" size="iconSm" aria-label="Seitenleiste einklappen" onClick={toggle}><ChevronsLeft size={17} /></Button>}</div>
        {small ? <Button variant="ghost" size="iconSm" aria-label="Seitenleiste ausklappen" className="mx-auto mb-2 rotate-180" onClick={toggle}><ChevronsLeft size={17} /></Button> : <div className="mb-3 px-1"><Segmented<Scope> label="Ansicht" className="w-full [&>button]:px-2" value={scope} onChange={setScope} options={[['alle', 'Alles'], ['privat', 'Privat'], ['gemeinsam', 'Zu zweit']]} /></div>}
        <nav aria-label="Hauptnavigation" className="no-scrollbar -mx-1 flex-1 overflow-y-auto px-1">{NAV.map(([h, l, I]) => { const a = active(path, h); const link = <Link href={h} aria-current={a ? 'page' : undefined} aria-label={small ? l : undefined} className={cn('relative flex h-10.5 items-center gap-3 rounded-[14px] px-3 text-sm font-medium', small && 'justify-center', a ? 'text-on-primary' : 'text-muted hover:bg-sunken hover:text-ink')}>{a && <motion.span layoutId="nav" className="absolute inset-0 rounded-[14px] bg-primary" />}<I size={18} className="relative shrink-0" strokeWidth={a ? 2.2 : 1.9} />{!small && <span className="relative">{l}</span>}</Link>; return small ? <Tip key={h} label={l}>{link}</Tip> : <div key={h}>{link}</div>; })}</nav>
        <div className={cn('mt-3 flex items-center px-2', small ? 'flex-col gap-2' : 'justify-between')}><Link href="/einstellungen" title="Profile und Einstellungen" className="flex -space-x-2">{people.map((p) => <span key={p.id} className="rounded-full ring-2 ring-bg"><Avatar p={p} size={34} /></span>)}</Link>{!small && <SyncNote online={online} pending={sync.pending} />}</div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className={cn('z-30 flex items-center gap-1.5 px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-2 md:px-8 md:pt-5', home ? 'absolute right-0 md:right-0' : 'sticky top-0 justify-end bg-bg/85 backdrop-blur-lg')}>
          {!home && <Link href="/" className="mr-auto flex items-center gap-2 md:hidden" aria-label="AMORA, zur Übersicht"><Circles size={18} /><span className="display text-2xl">AMORA</span></Link>}
          <TopButton glass={home} label="Suchen" onClick={() => setSearch(true)}><Search size={19} /></TopButton>
          <Link href="/mitteilungen" aria-label={unread ? `Mitteilungen, ${unread} ungelesen` : 'Mitteilungen'} className={cn('relative grid size-11 place-items-center rounded-full', home ? 'bg-night/25 text-white backdrop-blur-md hover:bg-night/40' : 'hover:bg-sunken')}><Bell size={19} />{unread > 0 && <span className="num absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose px-1 text-[11px] font-bold text-night">{unread > 9 ? '9+' : unread}</span>}</Link>
          <button type="button" onClick={() => setCreate(true)} className={cn('hidden h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold md:flex', home ? 'bg-[#faf9f6] text-night' : 'bg-primary text-on-primary')}><Plus size={17} />Neu</button>
        </div>
        <main id="inhalt" tabIndex={-1} className={cn('mx-auto outline-none', home ? '' : 'max-w-[1240px] px-4 pt-3 md:px-8', 'pb-36 md:pb-16')}>
          <motion.div key={path} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut' }}>{children}</motion.div>
        </main>
      </div>
      <nav aria-label="Hauptnavigation mobil" className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="mx-auto flex h-[68px] max-w-md items-center justify-around rounded-[26px] bg-surface/95 px-2 shadow-pop ring-1 ring-line backdrop-blur-xl">
          {NAV.filter(([h]) => ['/', '/aufgaben'].includes(h)).map(([h, l, I]) => <Tab key={h} href={h} label={h === '/' ? 'Home' : l} icon={I} on={active(path, h)} />)}
          <button type="button" aria-label="Erstellen" aria-expanded={create} onClick={() => { haptic(); setCreate(true); }} className="grid size-14 place-items-center rounded-[20px] bg-primary text-on-primary transition-transform active:scale-95"><motion.span animate={{ rotate: create ? 45 : 0 }}><Plus size={25} /></motion.span></button>
          <Tab href="/einkauf" label="Einkauf" icon={ShoppingBasket} on={active(path, '/einkauf')} />
          <button type="button" onClick={() => setMore(true)} className="grid h-14 w-16 place-items-center content-center gap-1 text-[11px] font-semibold text-muted"><MenuIcon size={21} />Mehr</button>
        </div>
      </nav>
      <AnimatePresence>{!online && <motion.p role="status" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="fixed bottom-26 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-night px-4 py-2 text-[13px] font-medium whitespace-nowrap text-white md:bottom-6"><WifiOff size={15} />Offline{sync.pending ? `, ${sync.pending} ${sync.pending === 1 ? 'Änderung wartet' : 'Änderungen warten'}` : ''}</motion.p>}</AnimatePresence>
      <CreateSheet open={create} setOpen={setCreate} />
      <Sheet open={more} onOpenChange={setMore} title="Mehr"><Segmented<Scope> label="Ansicht" className="mb-4 w-full" value={scope} onChange={setScope} options={[['alle', 'Alles'], ['privat', 'Privat'], ['gemeinsam', 'Zu zweit']]} /><div className="grid grid-cols-3 gap-2">{NAV.filter(([h]) => !['/', '/aufgaben', '/einkauf'].includes(h)).map(([h, l, I]) => <Link key={h} href={h} onClick={() => setMore(false)} className="grid h-24 place-items-center content-center gap-2 rounded-[20px] bg-sunken text-center text-[13px] font-semibold"><I size={21} className="text-ok" />{l}</Link>)}</div></Sheet>
      <GlobalSearch open={search} setOpen={setSearch} />
    </div>
  );
}
const TopButton = ({ glass, label, children, ...p }: { glass: boolean; label: string; children: ReactNode; onClick: () => void }) => <button type="button" aria-label={label} {...p} className={cn('grid size-11 place-items-center rounded-full', glass ? 'bg-night/25 text-white backdrop-blur-md hover:bg-night/40' : 'hover:bg-sunken')}>{children}</button>;
const SyncNote = ({ online, pending }: { online: boolean; pending: number }) => <span className="text-xs text-muted" role="status">{!online ? 'Offline' : pending ? 'Wird gesichert …' : 'Gesichert'}</span>;
const Tab = ({ href, label, icon: I, on }: { href: string; label: string; icon: LucideIcon; on: boolean }) => <Link href={href} aria-current={on ? 'page' : undefined} className={cn('grid h-14 w-16 place-items-center content-center gap-1 text-[11px] font-semibold', on ? 'text-ink' : 'text-muted')}><I size={21} strokeWidth={on ? 2.4 : 1.9} />{label}</Link>;

function CreateSheet({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const quick = useQuick(), edit = useEditor(), router = useRouter(), lists = useRows('shopping_lists').rows; const first = [...lists].sort((a, b) => a.position - b.position)[0];
  const go = (f: () => void) => () => { setOpen(false); setTimeout(f, 120); };
  const a: [string, LucideIcon, string, () => void][] = [
    ['Aufgabe erstellen', ListTodo, 'sage', () => edit('task')], ['Termin hinzufügen', CalendarDays, 'ocean', () => edit('event')], ['Produkt hinzufügen', ShoppingBasket, 'champagne', () => edit('shopping', { list_id: first?.id })], ['Rezept speichern', ChefHat, 'rose', () => router.push('/rezepte?neu=1')],
    ['Training doku\u00admentieren', Dumbbell, 'ocean', () => router.push('/fitness?start=1')], ['Wunsch hinzufügen', Heart, 'rose', () => edit('wish')], ['Erinnerung hochladen', Images, 'sage', () => router.push('/erinnerungen?hochladen=1')], ['Ausgabe hinzufügen', Wallet, 'champagne', () => edit('expense')], ['Vorrat erfassen', Archive, 'sage', () => edit('pantry')], ['Fortschritt hinzufügen', Target, 'rose', () => quick({})]];
  return <Sheet open={open} onOpenChange={setOpen} title="Was kommt dazu?"><div className="grid grid-cols-3 gap-2.5">{a.map(([l, I, c, f], i) => <motion.button key={l} type="button" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }} onClick={go(f)} className="flex h-28 flex-col justify-between rounded-[20px] p-3 text-left text-[13px] leading-tight hyphens-auto font-semibold transition-transform active:scale-[.97]" style={{ background: `var(--${c}-soft)` }}><I size={21} />{l}</motion.button>)}</div></Sheet>;
}
