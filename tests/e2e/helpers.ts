import { expect, type Browser, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import type { Database } from '../../src/lib/database.types';
export const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
if (!/127\.0\.0\.1|localhost/.test(env.NEXT_PUBLIC_SUPABASE_URL)) throw new Error('E2E-Tests laufen nur gegen den lokalen Teststapel.');
export const admin = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
export const PW = 'Sicheres-Passwort-2027', cron = (p: Page) => p.request.post('/api/cron', { headers: { authorization: `Bearer ${env.CRON_SECRET}` }, timeout: 60_000 });
export async function login(b: Browser, who: 'anis' | 'melina', o = {}) { const c = await b.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce', serviceWorkers: 'block', ...o }), p = await c.newPage(); await p.goto('/login'); await p.getByLabel('E-Mail').fill(`${who}@oura.test`); await p.getByLabel('Passwort').fill(PW); await p.getByRole('button', { name: 'Anmelden' }).click(); await expect(p.getByRole('region', { name: 'Begrüßung' })).toBeVisible(); return p; }
