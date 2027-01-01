import { describe, expect, it, vi } from 'vitest';
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 1).toString('base64');
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set() {} }) }));
import { dueRun } from '@/lib/server/automations';
import { decrypt, encrypt, readState, signState } from '@/lib/server/http';
import { nextWeek, storage, violations } from '@/lib/server/mealplan';
import { quietUntil } from '@/lib/server/notify';
import { draftFromLd, fetchPublic, jsonLd } from '@/lib/server/recipes';
import { costOf } from '@/lib/server/ai';
import { budgetSpent, csvDay, money, parseCsv } from '@/lib/domain/finance';
import { habitStats } from '@/lib/domain/habits';
const diet = (flags: string[], x = {}) => ({ flags, allergies: [], intolerances: [], preferred: [], excluded: [], kcal: null, ...x });
describe('Ernährungsregeln und Haltbarkeit', () => {
  it('erkennt Verstöße', () => { expect(violations('Carbonara', [{ name: 'Speck' }], diet(['halal']))).toHaveLength(1); expect(violations('Coq au vin', [{ name: 'Rotwein' }], diet(['no_alcohol']))).toHaveLength(1); expect(violations('Pasta', [{ name: 'Haselnüsse' }], diet([], { allergies: ['Haselnüsse'] }))).toHaveLength(1); expect(violations('Curry', [{ name: 'Hähnchen' }], diet(['vegetarian']))).toHaveLength(1); });
  it('meldet Erlaubtes nicht', () => { expect(violations('Salat', [{ name: 'Weinessig' }, { name: 'Putensalami' }, { name: 'Weintrauben' }], diet(['halal']))).toEqual([]); expect(violations('Curry', [{ name: 'Kokosmilch' }], diet(['vegan']))).toEqual([]); });
  const m = (n: string, d = 7, f = true) => ({ title: n, ingredients: [], fridge_days: d, freezable: f, reheating: '' });
  it('begrenzt die Kühlzeit unabhängig vom Modell', () => { expect(storage(0, m('Reispfanne')).to_freeze).toBe(false); expect(storage(1, m('Reispfanne')).to_freeze).toBe(true); expect(storage(2, m('Hähnchencurry')).to_freeze).toBe(true); expect(storage(2, m('Linseneintopf')).to_freeze).toBe(false); expect(storage(6, m('Salat', 1, false)).storage_hint).toContain('frisch'); });
  it('plant ab Freitag die folgende Woche', () => { expect(nextWeek('2027-01-01')).toBe('2027-01-04'); expect(nextWeek('2027-01-04')).toBe('2027-01-11'); expect(nextWeek('2027-01-03')).toBe('2027-01-04'); });
});
describe('Zeitpläne und Ruhezeiten', () => {
  const fr = { key: 'mealplan', weekday: 5, month_day: null, at: '08:00:00' };
  it('Freitag 08:00 Berlin, Winter und Sommer', () => { expect(dueRun(fr, new Date('2027-01-08T06:59:00Z'))).toBeNull(); expect(dueRun(fr, new Date('2027-01-08T07:01:00Z'))).toBe('2027-01-08'); expect(dueRun(fr, new Date('2027-07-09T06:01:00Z'))).toBe('2027-07-09'); expect(dueRun(fr, new Date('2027-01-08T14:00:00Z'))).toBeNull(); });
  it('holt verpasste Läufe über Mitternacht nach; Monatserster', () => { expect(dueRun({ ...fr, at: '23:30' }, new Date('2027-01-09T01:00:00Z'))).toBe('2027-01-08'); expect(dueRun({ key: 'm', weekday: null, month_day: 1, at: '09:00' }, new Date('2027-02-01T09:00:00Z'))).toBe('2027-02-01'); });
  it('Ruhezeit über Mitternacht', () => { expect(quietUntil('22:00', '07:00', new Date('2027-01-08T22:00:00Z'))?.toISOString()).toBe('2027-01-09T06:00:00.000Z'); expect(quietUntil('22:00', '07:00', new Date('2027-01-08T12:00:00Z'))).toBeNull(); });
});
describe('Sicherheit', () => {
  it('verschlüsselt Tokens und erkennt Manipulation', () => { const c = encrypt('geheim'); expect(c).not.toContain('geheim'); expect(decrypt(c)).toBe('geheim'); expect(() => decrypt(c.slice(0, -2) + (c.endsWith('AA') ? 'BB' : 'AA'))).toThrow(); });
  it('weist gefälschte Bestätigungen ab', () => { const s = signState({ a: 1 }); expect(readState<{ a: number }>(s).a).toBe(1); const [, sig] = s.split('.'); expect(() => readState(`${Buffer.from('{"a":2,"exp":9999999999999}').toString('base64url')}.${sig}`)).toThrow(); });
  it.each(['http://127.0.0.1/', 'http://10.0.0.5/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://169.254.169.254/', 'file:///etc/passwd', 'http://192.168.1.1:8080/'])('blockiert interne Adresse %s', async (u) => { await expect(fetchPublic(u)).rejects.toThrow(); });
  it('unbekanntes Modell wird vorsichtig teuer gerechnet', () => { expect(costOf('unbekannt', 1e6, 0)).toBe(8); expect(costOf('gpt-6.1-terra', 1e6, 1e6)).toBe(6); });
});
describe('Import', () => {
  it('liest schema.org ohne etwas zu erfinden', () => { const d = draftFromLd(jsonLd('<script type="application/ld+json">{"@graph":[{"@type":["Recipe"],"name":"Suppe &amp; Brot","recipeYield":"4 Portionen","cookTime":"PT1H10M","recipeIngredient":["200 g rote Linsen","½ Zwiebel, gehackt","Salz"],"recipeInstructions":[{"@type":"HowToStep","text":"Bei 180 °C backen."}]}]}</script>')!); expect(d).toMatchObject({ title: 'Suppe & Brot', servings: 4, cook_min: 70, missing: [] }); expect(d.ingredients).toMatchObject([{ name: 'rote Linsen', quantity: 200, unit: 'g' }, { name: 'Zwiebel', quantity: 0.5, note: 'gehackt' }, { name: 'Salz', quantity: null }]); expect(d.steps[0].temperature_c).toBe(180); });
  it('CSV mit deutschen Beträgen', () => { expect(parseCsv('Datum;Zweck;Betrag\n01.01.27;"Rewe; Markt";-1.234,56')).toEqual([['Datum', 'Zweck', 'Betrag'], ['01.01.27', 'Rewe; Markt', '-1.234,56']]); expect(money('-1.234,56 €')).toBe(-1234.56); expect(money('12.50')).toBe(12.5); expect(csvDay('1.2.27')).toBe('2027-02-01'); });
  it('Budgets zählen nur Passendes', () => { const e = (o: object) => ({ amount: 10, category: 'Lebensmittel', spent_on: '2027-01-05', budget_id: null, trip_id: null, ...o }) as never; expect(budgetSpent({ id: 'b', kind: 'monat', category: 'Lebensmittel', trip_id: null } as never, [e({}), e({ spent_on: '2026-12-05' }), e({ budget_id: 'x' }), e({ category: 'Kino', budget_id: 'b' })], '2027-01')).toBe(20); });
  it('Serien: laufende Woche unterbricht nicht', () => expect(habitStats(['2026-12-22', '2026-12-23', '2026-12-15', '2026-12-16'], 2, '2027-01-01', '2026-12-01').streak).toBe(2));
  it('Serien zählen erfüllte Wochen', () => expect(habitStats(['2026-12-22', '2026-12-23', '2026-12-15', '2026-12-16'], 2, '2026-12-28', '2026-12-01').streak).toBe(2));
});
