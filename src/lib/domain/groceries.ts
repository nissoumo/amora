/** Reine Logik rund um Lebensmittel: Einheiten, Kategorien, Eingabe, Zusammenfassen. */
export const CATEGORIES = ['Obst und Gemüse', 'Fleisch und Fisch', 'Milchprodukte', 'Brot und Backwaren', 'Getränke', 'Tiefkühlprodukte', 'Gewürze', 'Haushaltsartikel', 'Drogerie', 'Sonstiges'] as const;
export const UNITS = ['Stück', 'g', 'kg', 'ml', 'l', 'EL', 'TL', 'Packung', 'Dose', 'Glas', 'Flasche', 'Bund', 'Zehe', 'Scheibe', 'Prise', 'Becher', 'Tüte', 'Kasten'];
export const LOCATIONS = ['Kühlschrank', 'Gefrierschrank', 'Vorratsraum', 'Badezimmer', 'Reinigungsmittel', 'Haushaltsbedarf', 'Geschenkvorrat'];

const words: [typeof CATEGORIES[number], string][] = [
  ['Tiefkühlprodukte', 'tiefkühl|tk |tk-|eiscreme|speiseeis|fischstäbchen|pommes'],
  ['Drogerie', 'shampoo|duschgel|zahnpasta|zahnbürst|deo|creme$|sonnencreme|rasier|seife|windel|taschentuch|taschentücher|wattepad|tampon|binden|parfum|pflaster|lippenpflege|conditioner|spülung'],
  ['Haushaltsartikel', 'toilettenpapier|klopapier|küchenrolle|müllbeutel|müllsäck|spülmittel|spültab|waschmittel|weichspüler|schwamm|schwämme|alufolie|frischhaltefolie|backpapier|batterie|glühbirne|kerze|reiniger|entkalker|servietten'],
  ['Gewürze', 'salz|pfeffer|paprikapulver|kreuzkümmel|kurkuma|zimt|oregano|thymian|curry|ras el hanout|harissa|muskat|gewürz|chiliflocken|lorbeer|koriandersamen|brühe|vanille|safran'],
  ['Getränke', 'wasser$|sprudel|saft|cola|limo|kaffee|espresso|tee$|schorle|bier|wein$|hafermilch|mandelmilch|sojamilch|eistee'],
  ['Milchprodukte', 'milch|joghurt|quark|käse|butter$|sahne|skyr|feta|mozzarella|parmesan|gouda|ei$|eier|schmand|frischkäse|halloumi|kefir|ayran|crème|creme fraiche|ricotta'],
  ['Brot und Backwaren', 'brot|brötchen|toast|baguette|croissant|wrap|tortilla|fladen|brezel|bagel|semmel|naan|pita'],
  ['Fleisch und Fisch', 'hähnchen|hühnchen|huhn|rind|hack|lamm|pute|lachs|thunfisch|fisch|garnele|steak|wurst|merguez|sucuk|salami|schinken|kabeljau|forelle|ente|fleisch'],
  ['Obst und Gemüse', 'apfel|äpfel|banane|tomate|gurke|zwiebel|knoblauch|kartoffel|karotte|möhre|paprika|zucchini|aubergine|salat|spinat|brokkoli|blumenkohl|kohl|lauch|sellerie|avocado|zitrone|limette|orange|mandarine|beere|traube|birne|mango|ananas|melone|kiwi|pfirsich|ingwer|petersilie|basilikum|koriander|minze|pilz|champignon|kürbis|süßkartoffel|spargel|radieschen|rucola|dattel|feige|granatapfel|bohnen grün|grüne bohnen|fenchel|dill|schnittlauch|frühlingszwiebel|schalotte|rosmarin'],
];
const rx = words.map(([c, w]) => [c, new RegExp(w, 'i')] as const);
export function categorize(name: string): typeof CATEGORIES[number] {
  const n = name.trim().toLowerCase();
  if (/butternut/.test(n)) return 'Obst und Gemüse';
  if (/erdnussbutter|kokosmilch/.test(n)) return 'Sonstiges';
  if (/hafermilch|mandelmilch|sojamilch/.test(n)) return 'Getränke';
  return rx.find(([, r]) => r.test(n))?.[0] ?? 'Sonstiges';
}
const irregular: Record<string, string> = { eier: 'ei', äpfel: 'apfel', zwiebeln: 'zwiebel', tomaten: 'tomate', kartoffeln: 'kartoffel', karotten: 'karotte', möhren: 'karotte', möhre: 'karotte', bananen: 'banane', zitronen: 'zitrone', paprikas: 'paprika', gurken: 'gurke', knoblauchzehen: 'knoblauch', knoblauchzehe: 'knoblauch', hühnerbrust: 'hähnchenbrust', hähnchenbrustfilet: 'hähnchenbrust', hühnerbrustfilet: 'hähnchenbrust', avocados: 'avocado', limetten: 'limette', orangen: 'orange', auberginen: 'aubergine', zucchinis: 'zucchini', frühlingszwiebeln: 'frühlingszwiebel', schalotten: 'schalotte', süßkartoffeln: 'süßkartoffel', brötchens: 'brötchen', champignon: 'champignons', linse: 'linsen' };
/** Schlüssel, unter dem dasselbe Produkt wiedererkannt wird. Eigenschaften wie „rot“ bleiben erhalten, denn rote Linsen sind keine Tellerlinsen. */
export function normKey(name: string) {
  return name.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/,.*$/, ' ').replace(/\b(frische[rsn]?|bio|große?[rsn]?|kleine?[rsn]?|gehackte?[rsn]?|gewürfelte?[rsn]?)\b/g, ' ').replace(/\s+/g, ' ').trim().split(' ').map((w) => irregular[w] ?? w).join(' ');
}
const unitAlias: Record<string, string> = { gramm: 'g', gr: 'g', g: 'g', kilo: 'kg', kilogramm: 'kg', kg: 'kg', ml: 'ml', milliliter: 'ml', l: 'l', liter: 'l', cl: 'cl', dl: 'dl', el: 'EL', esslöffel: 'EL', tl: 'TL', teelöffel: 'TL', stk: 'Stück', 'stk.': 'Stück', stück: 'Stück', st: 'Stück', x: 'Stück', pck: 'Packung', 'pck.': 'Packung', packung: 'Packung', packungen: 'Packung', päckchen: 'Packung', dose: 'Dose', dosen: 'Dose', glas: 'Glas', gläser: 'Glas', flasche: 'Flasche', flaschen: 'Flasche', bund: 'Bund', zehe: 'Zehe', zehen: 'Zehe', scheibe: 'Scheibe', scheiben: 'Scheibe', prise: 'Prise', prisen: 'Prise', becher: 'Becher', tüte: 'Tüte', kasten: 'Kasten' };
export const cleanUnit = (u: string | null | undefined) => (u ? unitAlias[u.trim().toLowerCase()] ?? u.trim() : null);
/** In Basiseinheit: Gewicht in g, Volumen in ml. Löffel zählen als Volumen nur untereinander, weil ein EL Mehl keine feste Grammzahl hat. */
export function toBase(q: number, unit: string | null): { q: number; unit: string } {
  switch (cleanUnit(unit)) {
    case 'kg': return { q: q * 1000, unit: 'g' }; case 'g': return { q, unit: 'g' };
    case 'l': return { q: q * 1000, unit: 'ml' }; case 'dl': return { q: q * 100, unit: 'ml' }; case 'cl': return { q: q * 10, unit: 'ml' }; case 'ml': return { q, unit: 'ml' };
    case 'EL': return { q: q * 3, unit: 'TL' }; case 'TL': return { q, unit: 'TL' };
    case null: return { q, unit: 'Stück' }; default: return { q, unit: cleanUnit(unit)! };
  }
}
const round = (n: number) => Math.round(n * 100) / 100;
export function fromBase(q: number, unit: string) {
  if (unit === 'g' && q >= 1000) return { q: round(q / 1000), unit: 'kg' };
  if (unit === 'ml' && q >= 1000) return { q: round(q / 1000), unit: 'l' };
  if (unit === 'TL' && q >= 3) return { q: round(q / 3), unit: 'EL' };
  return { q: round(q), unit };
}
export type Ingredient = { name: string; quantity: number | null; unit: string | null };
export type Needed = { name: string; norm_key: string; quantity: number | null; unit: string | null; category: string; note: string | null };
/**
 * Zutaten zusammenfassen und bestätigte Vorräte abziehen. Nur gleiche Produkte mit verträglichen Einheiten werden addiert.
 * Zutaten ohne Menge bleiben als eigene Zeile „Menge offen“ stehen, statt eine Menge zu erfinden.
 */
export function consolidate(ingredients: Ingredient[], pantry: Ingredient[] = []): Needed[] {
  const m = new Map<string, { name: string; key: string; q: number | null; unit: string }>();
  for (const i of ingredients) {
    if (!i.name.trim()) continue; const key = normKey(i.name);
    const b = i.quantity == null ? { q: null, unit: '' } : toBase(i.quantity, i.unit); const id = `${key}|${b.unit}`, old = m.get(id);
    if (old) { if (old.q != null && b.q != null) old.q += b.q; } else m.set(id, { name: i.name.trim(), key, q: b.q, unit: b.unit });
  }
  for (const p of pantry) {
    if (p.quantity == null) continue; const b = toBase(p.quantity, p.unit), key = normKey(p.name), hit = m.get(`${key}|${b.unit}`);
    if (hit?.q != null) hit.q -= b.q; const open = m.get(`${key}|`); if (open && p.quantity > 0) m.delete(`${key}|`);
  }
  const out: Needed[] = [];
  for (const e of m.values()) {
    if (e.q != null && e.q <= 0.001) continue;
    const covered = e.q == null && [...m.values()].some((x) => x.key === e.key && x.q != null); if (covered) continue;
    const f = e.q == null ? { q: null, unit: null } : fromBase(e.q, e.unit);
    out.push({ name: e.name, norm_key: e.key, quantity: f.q, unit: f.unit, category: categorize(e.name), note: e.q == null ? 'Menge offen' : null });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
/** „2 l Milch“, „Eier 6“, „500g Hackfleisch“ → Menge, Einheit, Name */
export function parseItem(s: string): Ingredient {
  const t = s.trim().replace(/\s+/g, ' '); const n = (x: string) => (x.includes('/') ? +x.split('/')[0] / +x.split('/')[1] : x === '½' ? 0.5 : parseFloat(x.replace(',', '.')));
  let m = t.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?|½)\s*([a-zäöü.]+)?\s+(.+)$/i);
  if (m) { const u = m[2] && unitAlias[m[2].toLowerCase()]; return u ? { quantity: n(m[1]), unit: u, name: cap(m[3]) } : { quantity: n(m[1]), unit: null, name: cap([m[2], m[3]].filter(Boolean).join(' ')) }; }
  m = t.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/); if (m) return { quantity: n(m[1]), unit: null, name: cap(m[2]) };
  m = t.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*([a-zäöü]+)?$/i); if (m && (!m[3] || unitAlias[m[3].toLowerCase()])) return { quantity: n(m[2]), unit: m[3] ? unitAlias[m[3].toLowerCase()] : null, name: cap(m[1]) };
  return { name: cap(t), quantity: null, unit: null };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const amount = (q: number | null, u: string | null) => (q == null ? '' : `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(q)}${u && u !== 'Stück' ? ` ${u}` : ''}`);
