import { describe, expect, it } from 'vitest';
import { categorize, consolidate, normKey, parseItem } from '@/lib/domain/groceries';
import { berlinToUtc, monday, occurrences } from '@/lib/dates';
import { buildEntries, easter, toIcs } from '@/lib/domain/calendar';
import { daySummary } from '@/lib/domain/summary';
import { inView, type Task } from '@/lib/domain/tasks';
const i = (name: string, quantity: number | null, unit: string | null) => ({ name, quantity, unit });

describe('Zutaten zusammenfassen', () => {
  it('addiert 300 g und 500 g Hähnchen zu 800 g', () => expect(consolidate([i('Hähnchenbrust', 300, 'g'), i('Hähnchenbrust', 500, 'g')])).toMatchObject([{ quantity: 800, unit: 'g' }]));
  it('rechnet verträgliche Einheiten um', () => expect(consolidate([i('Milch', 0.5, 'l'), i('Milch', 700, 'ml')])).toMatchObject([{ quantity: 1.2, unit: 'l' }]));
  it('trennt unverträgliche Einheiten', () => expect(consolidate([i('Tomaten', 400, 'g'), i('Tomate', 2, 'Stück')])).toHaveLength(2));
  it('trennt verschiedene Produkte', () => expect(consolidate([i('rote Linsen', 200, 'g'), i('Linsen', 200, 'g')])).toHaveLength(2));
  it('zieht Vorräte ab und lässt Gedecktes weg', () => { const r = consolidate([i('Reis', 500, 'g'), i('Eier', 4, null)], [i('Reis', 0.2, 'kg'), i('Ei', 10, 'Stück')]); expect(r).toMatchObject([{ name: 'Reis', quantity: 300, unit: 'g' }]); });
  it('erfindet keine Menge', () => expect(consolidate([i('Petersilie', null, null)])).toMatchObject([{ quantity: null, note: 'Menge offen' }]));
  it('ist unabhängig von der Reihenfolge', () => { const a = [i('Zwiebeln', 2, null), i('Zwiebel', 1, 'Stück'), i('Öl', 2, 'EL'), i('Öl', 1, 'TL')]; expect(consolidate(a).map((x) => x.quantity)).toEqual(consolidate([...a].reverse()).map((x) => x.quantity)); });
});
describe('Eingabe und Kategorien', () => {
  it.each([['2 l Milch', 2, 'l', 'Milch'], ['500g Hackfleisch', 500, 'g', 'Hackfleisch'], ['Eier 6', 6, null, 'Eier'], ['3 Bananen', 3, null, 'Bananen'], ['1,5 kg kartoffeln', 1.5, 'kg', 'Kartoffeln'], ['Brot', null, null, 'Brot'], ['2 rote Paprika', 2, null, 'Rote Paprika']])('%s', (s, q, u, n) => expect(parseItem(s)).toEqual({ quantity: q, unit: u, name: n }));
  it.each([['Milch', 'Milchprodukte'], ['Bananen', 'Obst und Gemüse'], ['Hähnchenbrust', 'Fleisch und Fisch'], ['Toilettenpapier', 'Haushaltsartikel'], ['Kreuzkümmel', 'Gewürze'], ['Hafermilch', 'Getränke'], ['Shampoo', 'Drogerie'], ['TK Spinat', 'Tiefkühlprodukte'], ['Eier', 'Milchprodukte'], ['Reis', 'Sonstiges'], ['Butternutkürbis', 'Obst und Gemüse']])('%s → %s', (n, c) => expect(categorize(n)).toBe(c));
  it('erkennt Mehrzahl', () => expect(normKey('Frische Eier (Größe M)')).toBe('ei'));
});
describe('Zeit', () => {
  it('beachtet Sommer- und Winterzeit', () => { expect(berlinToUtc('2027-01-08', '08:00').toISOString()).toBe('2027-01-08T07:00:00.000Z'); expect(berlinToUtc('2027-07-09', '08:00').toISOString()).toBe('2027-07-09T06:00:00.000Z'); expect(berlinToUtc('2027-03-28', '10:00').toISOString()).toBe('2027-03-28T08:00:00.000Z'); });
  it('Woche beginnt am Montag', () => { expect(monday('2027-01-03')).toBe('2026-12-28'); expect(monday('2027-01-04')).toBe('2027-01-04'); });
  it('Wiederholungen', () => { expect(occurrences('2027-01-31', { freq: 'monthly', interval_count: 1, until: null }, '2027-02-01', '2027-04-30')).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']); expect(occurrences('1994-06-12', { freq: 'yearly', interval_count: 1, until: null }, '2027-01-01', '2027-12-31')).toEqual(['2027-06-12']); expect(occurrences('2020-01-01', { freq: 'weekly', interval_count: 2, until: '2027-01-20' }, '2027-01-01', '2027-02-28')).toEqual(['2027-01-06', '2027-01-20']); });
  it('Ostern', () => { expect(easter(2027)).toBe('2027-03-28'); expect(easter(2026)).toBe('2026-04-05'); });
});
describe('Zusammenfassung, Ansichten, Kalender', () => {
  const base = { tasks: 3, overdue: 0, events: [], shopOpen: 1, shopDone: 9, prepDay: '2027-01-03', today: '2027-01-01' };
  it('entspricht dem Beispiel', () => expect(daySummary(base)).toBe('Heute stehen drei Aufgaben an. Eure Einkaufsliste ist fast vollständig. Für Sonntag ist euer Meal Prep geplant.'));
  it('behauptet nichts ohne Daten', () => expect(daySummary({ ...base, tasks: 0, shopOpen: 0, shopDone: 0, prepDay: null })).toBe('Heute steht keine Aufgabe an.'));
  it('Aufgabenansichten', () => { const t = (o: object) => ({ status: 'offen', archived_at: null, due_date: null, assignee_id: null, visibility: 'shared', ...o }) as Task; expect(inView(t({ due_date: '2027-01-03' }), 'woche', 'x', '2027-01-01')).toBe(true); expect(inView(t({ due_date: '2027-01-04' }), 'woche', 'x', '2027-01-01')).toBe(false); expect(inView(t({ due_date: '2026-12-31' }), 'ueberfaellig', 'x', '2027-01-01')).toBe(true); expect(inView(t({ status: 'erledigt', due_date: '2027-01-01' }), 'heute', 'x', '2027-01-01')).toBe(false); });
  const ev = { id: '1', title: 'Feier, groß', start_date: '2027-06-26', end_date: null, start_time: '14:00:00', end_time: '23:00:00', location: null, notes: null, recurring_rule_id: null, assignee_id: null, visibility: 'shared', kind: 'termin' } as never;
  it('ICS ist korrekt maskiert', () => { const s = toIcs([ev], new Map()); expect(s).toContain('SUMMARY:Feier\\, groß'); expect(s).toContain('DTSTART;TZID=Europe/Berlin:20270626T140000'); });
  it('mehrtägige Reisen erscheinen an jedem Tag', () => expect(buildEntries('2027-07-01', '2027-07-31', { events: [], rules: new Map(), trips: [{ id: 't', title: 'Algerien', start_date: '2027-06-29', end_date: '2027-07-03', status: 'geplant', visibility: 'shared' } as never] })).toHaveLength(3));
});
