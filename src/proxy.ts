import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const open = ['/login', '/einladung', '/einrichten', '/passwort', '/offline', '/api/setup', '/api/invitations/accept', '/api/cron', '/api/health', '/api/calendar'];

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (l) => { l.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); l.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); },
    },
  });
  const { data } = await sb.auth.getUser();
  const isOpen = open.some((p) => path === p || path.startsWith(`${p}/`));
  const go = (to: string) => { const r = NextResponse.redirect(new URL(to, req.nextUrl)); res.cookies.getAll().forEach((c) => r.cookies.set(c)); return r; };
  if (!data.user && !isOpen) return path.startsWith('/api/') ? NextResponse.json({ error: 'Bitte melde dich an.' }, { status: 401 }) : go(`/login${path === '/' ? '' : `?weiter=${encodeURIComponent(path)}`}`);
  if (data.user && path === '/login') return go('/');
  return res;
}
export const config = { matcher: ['/((?!_next/|icons/|sw.js|manifest.webmanifest|favicon.ico).*)'] };
