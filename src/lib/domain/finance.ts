import type { Row } from '../database.types';
export type Exp = Row<'expenses'>;
/** Was auf ein Budget zählt: ausdrücklich zugeordnet, dieselbe Reise oder dieselbe Kategorie. */
export const budgetSpent = (b: Row<'budgets'>, ex: Exp[], month: string) => ex.filter((e) => (e.budget_id ? e.budget_id === b.id : b.trip_id ? e.trip_id === b.trip_id : !!b.category && e.category === b.category) && (b.kind === 'hochzeit' || b.kind === 'reise' || e.spent_on.startsWith(month))).reduce((s, e) => s + e.amount, 0);
/** CSV (Semikolon, Komma oder Tab; Anführungszeichen; deutsche Beträge und Daten) */
export function parseCsv(t: string): string[][] {
  const head = t.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0], sep = [';', '\t', ','].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]; const rows: string[][] = []; let cur: string[] = [], v = '', q = false; const s = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"' && s[i + 1] === '"') { v += '"'; i++; } else if (c === '"') q = false; else v += c; } else if (c === '"') q = true; else if (c === sep) { cur.push(v.trim()); v = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; cur.push(v.trim()); v = ''; if (cur.some(Boolean)) rows.push(cur); cur = []; } else v += c; }
  cur.push(v.trim()); if (cur.some(Boolean)) rows.push(cur); return rows;
}
export function money(s: string): number | null { let x = s.replace(/[€\s]|EUR/gi, ''); if (/,\d{1,2}$/.test(x)) x = x.replace(/\./g, '').replace(',', '.'); else x = x.replace(/,/g, ''); const n = Number(x); return x && Number.isFinite(n) ? n : null; }
export function csvDay(s: string): string | null { let m = s.match(/^(\d{4})-(\d\d)-(\d\d)/); if (m) return `${m[1]}-${m[2]}-${m[3]}`; m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/); return m ? `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; }
export const guessColumn = (h: string[], k: 'day' | 'title' | 'amount') => { const r = { day: /buchungstag|datum|date|valuta/i, title: /verwendungszweck|empf|beguenstigt|begünstigt|beschreibung|name|titel/i, amount: /betrag|umsatz|amount/i }[k]; return h.findIndex((x) => r.test(x)); };
const CAT: [string, RegExp][] = [['Lebensmittel', /edeka|rewe|lidl|aldi|kaufland|netto|penny|markt/i], ['Mobilität', /shell|aral|tank|bvg|bahn|db vertrieb|uber/i], ['Wohnen', /miete|strom|gas|vattenfall|eon|internet|telekom|vodafone/i], ['Abos', /netflix|spotify|prime|disney|apple/i], ['Restaurant', /restaurant|lieferando|cafe|café|pizz|wolt/i], ['Gesundheit', /apotheke|dm|rossmann|arzt/i], ['Kleidung', /zalando|h&m|zara/i]];
export const guessCategory = (t: string) => CAT.find(([, r]) => r.test(t))?.[0] ?? 'Sonstiges';
