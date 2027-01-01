import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { admin, login } from './helpers';
const path = async (x: string) => x.startsWith('ZIEL:') ? `/ziele/${(await admin.from('goals').select('id').eq('title', x.slice(5)).not('period_id', 'is', null).single()).data!.id}` : x;
const reviews = async (p: Page) => { for (const kind of ['woche', 'monat', 'jahr']) expect((await p.request.post('/api/goals/review', { headers: { origin: 'http://localhost:3100' }, data: { kind, day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format() } })).ok()).toBe(true); };
const PAGES = ['/', '/aufgaben', '/kalender', '/kalender?ansicht=woche', '/ziele', '/ziele?ansicht=gewohnheiten', '/ziele?ansicht=zeitstrahl', '/ziele?ansicht=geschafft', '/ziele?ansicht=rueckblicke', '/ziele?zeitraum=monat&person=anis', '/ziele/start?jahr=2028', '/ziele/anpassen', 'ZIEL:Dehnen', 'ZIEL:Unsere Hochzeiten organisieren und feiern', 'ZIEL:Gemeinsame Ausflüge', `/ziele/rueckblick/${new Date().getFullYear()}`, '/einkauf', '/einkauf/markt', '/vorrat', '/rezepte', '/meal-prep', '/meal-prep/sonntag', '/fitness', '/reisen', '/wuensche', '/erinnerungen', '/finanzen', '/assistent', '/mitteilungen', '/einstellungen'];
test.beforeAll(() => { execSync('bash scripts/local/stack.sh && node scripts/local/seed.mjs', { stdio: 'ignore' }); });
for (const [w, h] of [[390, 844], [430, 932], [768, 1024], [1440, 900]]) test(`Layout ${w} x ${h}: kein Überlauf, keine Fehler`, async ({ browser }) => {
  test.setTimeout(240_000); const p = await login(browser, 'anis', { viewport: { width: w, height: h } }), errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message));
  await reviews(p); for (const x of PAGES) { await p.goto(await path(x)); await p.waitForTimeout(700); expect.soft(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), x).toBeLessThanOrEqual(0); } expect(errors).toEqual([]);
});
for (const scheme of ['light', 'dark'] as const) test(`Barrierefreiheit (WCAG 2.2 AA), ${scheme}`, async ({ browser }) => {
  test.setTimeout(240_000); const p = await login(browser, 'anis', { viewport: { width: 1440, height: 900 }, colorScheme: scheme }); const bad: string[] = [];
  await reviews(p); for (const x of PAGES) { await p.goto(await path(x)); await p.waitForTimeout(1200); const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); for (const v of r.violations) bad.push(`${x} ${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`.slice(0, 220)).join(' || ')}`); } expect(bad).toEqual([]);
});
test('App-Hülle: Offline-Start der Einkaufsliste', async ({ browser }) => {
  const p = await login(browser, 'anis', { serviceWorkers: 'allow' }); await p.goto('/einkauf'); await expect(p.getByText('Bananen')).toBeVisible(); await p.waitForTimeout(7000); await p.context().setOffline(true); await p.goto('/einkauf'); await expect(p.getByText('Bananen')).toBeVisible(); await p.goto('/aufgaben'); await expect(p.getByText('Standesamt anrufen')).toBeVisible(); const m = await (await fetch('http://localhost:3100/manifest.webmanifest')).json(); expect(m.display).toBe('standalone');
});
