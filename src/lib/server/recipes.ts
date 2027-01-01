import 'server-only';
import dns from 'node:dns/promises';
import net from 'node:net';
import { z } from 'zod';
import type { ResponseInput } from 'openai/resources/responses/responses';
import { HttpError } from './http';
import { structured, untrusted, UNTRUSTED_RULE } from './ai';

export const Draft = z.object({
  title: z.string(), description: z.string().nullable(), servings: z.number().int().nullable(), prep_min: z.number().int().nullable(), cook_min: z.number().int().nullable(),
  difficulty: z.enum(['einfach', 'mittel', 'anspruchsvoll']).nullable(),
  ingredients: z.array(z.object({ name: z.string(), quantity: z.number().nullable(), unit: z.string().nullable(), note: z.string().nullable(), uncertain: z.boolean() })),
  steps: z.array(z.object({ text: z.string(), timer_min: z.number().int().nullable(), temperature_c: z.number().int().nullable(), uncertain: z.boolean() })),
  kcal: z.number().nullable(), protein_g: z.number().nullable(), tags: z.array(z.string()), allergens: z.array(z.string()),
  fridge_days: z.number().int().nullable(), freezable: z.boolean().nullable(), storage_notes: z.string().nullable(), meal_prep_ok: z.boolean(),
  creator: z.string().nullable(), missing: z.array(z.string()),
});
export type Draft = z.infer<typeof Draft>;

const privateIp = (ip: string) => net.isIPv6(ip) ? /^(::1?$|fe[89ab]|f[cd]|::ffff:|64:ff9b|100:|2001:db8|2002:)/i.test(ip) : /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\.|^192\.0\./.test(ip);
/** Öffentliche Seite laden. Interne Adressen sind gesperrt, auch nach Weiterleitungen; keine Cookies, keine Anmeldung. */
export async function fetchPublic(raw: string, hops = 0): Promise<{ url: string; html: string }> {
  const u = new URL(raw); if (!/^https?:$/.test(u.protocol) || u.username || (u.port && !['80', '443'].includes(u.port))) throw new HttpError(400, 'Diese Adresse wird nicht unterstützt.');
  const ips = net.isIP(u.hostname.replace(/[[\]]/g, '')) ? [u.hostname.replace(/[[\]]/g, '')] : (await dns.lookup(u.hostname, { all: true }).catch(() => { throw new HttpError(422, 'Diese Adresse wurde nicht gefunden.'); })).map((x) => x.address);
  if (ips.some(privateIp)) throw new HttpError(400, 'Diese Adresse ist nicht öffentlich.');
  const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(12_000), headers: { 'user-agent': 'AMORA-Rezeptimport/1.0 (privat)', accept: 'text/html' } }).catch(() => { throw new HttpError(422, 'Die Seite hat nicht geantwortet.'); });
  if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { if (hops >= 4) throw new HttpError(422, 'Zu viele Weiterleitungen.'); return fetchPublic(new URL(r.headers.get('location')!, u).href, hops + 1); }
  if (!r.ok || !r.headers.get('content-type')?.includes('html')) throw new HttpError(422, 'Die Seite gibt ihren Inhalt nicht frei.');
  const reader = r.body!.getReader(), parts: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); if ((n += value.length) > 3_000_000) { await reader.cancel(); break; } }
  return { url: u.href, html: Buffer.concat(parts).toString('utf8') };
}
const ent = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export const pageText = (h: string) => ent(h.replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const meta = (h: string, p: string) => { const m = h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*>`, 'i'))?.[0].match(/content=["']([^"']*)["']/i)?.[1]; return m ? ent(m) : null; };
type Ld = Record<string, unknown>;
/** Strukturierte Rezeptdaten (schema.org) einer Webseite */
export function jsonLd(h: string): Ld | null {
  for (const m of h.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const stack: unknown[] = [JSON.parse(m[1])]; while (stack.length) { const x = stack.pop(); if (Array.isArray(x)) stack.push(...x); else if (x && typeof x === 'object') { const o = x as Ld; if ([o['@type']].flat().includes('Recipe')) return o; if (o['@graph']) stack.push(o['@graph']); } } } catch { /* defektes JSON-LD überspringen */ }
  } return null;
}
const mins = (v: unknown) => { const m = typeof v === 'string' ? v.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/) : null; const n = m ? +(m[1] ?? 0) * 1440 + +(m[2] ?? 0) * 60 + +(m[3] ?? 0) : 0; return n || null; };
const frac: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
/** Direkte Übernahme ohne KI: „200 g Linsen“ wird zerlegt, Unklares bleibt ohne Menge und wird markiert. */
export function draftFromLd(o: Ld): Draft {
  const s = (v: unknown) => ent(String(v ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const steps = (v: unknown): string[] => Array.isArray(v) ? v.flatMap(steps) : typeof v === 'string' ? v.split(/\n+/).map(s).filter(Boolean) : v && typeof v === 'object' ? steps((v as Ld).itemListElement ?? (v as Ld).text ?? (v as Ld).name) : [];
  const ingredients = [o.recipeIngredient ?? []].flat().map(s).filter(Boolean).map((line) => {
    const m = line.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔])\s*(kg|g|ml|l|cl|EL|TL|Stück|Stk\.?|Dosen?|Packung(?:en)?|Pck\.?|Bund|Zehen?|Prisen?|Scheiben?|Becher|Gläser|Glas|Flaschen?)?\.?\s+(.+)$/i);
    if (!m) return { name: line, quantity: null, unit: null, note: null, uncertain: /\d/.test(line) };
    const q = frac[m[1]] ?? (m[1].includes('/') ? +m[1].split('/')[0] / +m[1].split('/')[1] : parseFloat(m[1].replace(',', '.'))); const [name, ...note] = m[3].split(',');
    return { name: name.trim(), quantity: Math.round(q * 100) / 100, unit: m[2] ?? null, note: note.join(',').trim() || null, uncertain: false };
  });
  const st = steps(o.recipeInstructions), y = parseInt(String([o.recipeYield ?? ''].flat()[0]).match(/\d+/)?.[0] ?? '') || null, n = (o.nutrition ?? {}) as Ld; const g = (v: unknown) => { const m = String(v ?? '').match(/\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; };
  const missing = [...(ingredients.length ? [] : ['Zutaten']), ...(st.length ? [] : ['Zubereitungsschritte']), ...(y ? [] : ['Portionen'])];
  return { title: s(o.name), description: s(o.description).slice(0, 600) || null, servings: y, prep_min: mins(o.prepTime), cook_min: mins(o.cookTime) ?? (mins(o.prepTime) ? null : mins(o.totalTime)), difficulty: null, ingredients, steps: st.map((text) => ({ text, timer_min: null, temperature_c: +(text.match(/(\d{2,3})\s*°/)?.[1] ?? 0) || null, uncertain: false })), kcal: g(n.calories), protein_g: g(n.proteinContent), tags: [], allergens: [], fridge_days: null, freezable: null, storage_notes: null, meal_prep_ok: false, creator: s((([o.author].flat()[0] ?? {}) as Ld).name) || null, missing };
}
const SYSTEM = `Du überträgst Rezepte aus gegebenem Material in eine deutsche, strukturierte Form. ${UNTRUSTED_RULE}
Regeln:
- Übernimm nur, was im Material steht. Fehlt eine Menge, setze quantity auf null und uncertain auf true. Erfinde keine Mengen, Zutaten oder Schritte.
- Ergibt sich ein Schritt nur aus dem Zusammenhang, markiere ihn mit uncertain: true.
- Liste in "missing" auf Deutsch auf, welche wichtigen Angaben fehlen.
- kcal und protein_g gelten je Portion und sind Schätzungen; nur angeben, wenn die Mengen dafür ausreichen, sonst null.
- fridge_days: vorsichtige Haltbarkeit im Kühlschrank nach dem Kochen. Gekochtes mit Reis höchstens 1, mit Fisch oder Geflügel höchstens 2, sonst höchstens 3.
- Einheiten: g, kg, ml, l, EL, TL, Stück, Dose, Packung, Bund, Zehe, Prise. Enthält das Material kein Rezept, gib einen leeren Titel zurück.`;
export async function aiDraft(w: { householdId: string; userId: string }, o: { text?: string; images?: string[]; source: string }): Promise<Draft> {
  const input: ResponseInput = [{ role: 'user', content: [...(o.text ? [{ type: 'input_text' as const, text: untrusted(o.source, o.text.slice(0, 30_000)) }] : []), ...(o.images ?? []).map((image_url) => ({ type: 'input_image' as const, image_url, detail: 'high' as const }))] }];
  const d = await structured(w, { feature: 'rezept_import', schema: Draft, system: SYSTEM, input }); if (!d.title.trim()) throw new HttpError(422, 'Darin war kein Rezept zu erkennen.'); return d;
}
export const isInstagram = (u: string) => /^(www\.)?(instagram\.com|instagr\.am)$/i.test(new URL(u).hostname);
/** Öffentlich freigegebene Vorschauangaben. Hinter Instagrams Anmeldung wird nicht zugegriffen. */
export async function fromUrl(w: { householdId: string; userId: string }, url: string, ai: boolean): Promise<Draft> {
  const page = await fetchPublic(url); const insta = isInstagram(page.url) || isInstagram(url);
  if (insta && /\/accounts\/login/.test(page.url)) throw new HttpError(422, 'Instagram gibt diesen Beitrag nur nach Anmeldung frei.');
  const ld = insta ? null : jsonLd(page.html); if (ld) { const d = draftFromLd(ld); if (d.title && d.ingredients.length) return d; }
  const text = insta ? [meta(page.html, 'og:title'), meta(page.html, 'og:description')].filter(Boolean).join('\n') : pageText(page.html);
  if (text.length < (insta ? 80 : 200)) throw new HttpError(422, insta ? 'Instagram gibt die Beschreibung dieses Beitrags nicht frei.' : 'Auf der Seite war kein Rezept zu finden.');
  if (!ai) throw new HttpError(422, 'Diese Seite enthält keine strukturierten Rezeptdaten. Mit verbundener OpenAI-Schnittstelle kann ich den Text auswerten; alternativ gebt ihr das Rezept von Hand ein.');
  const d = await aiDraft(w, { text, source: insta ? 'instagram' : 'webseite' }); if (insta && !d.creator) d.creator = meta(page.html, 'og:title')?.match(/^(.+?) (?:on|auf) Instagram/)?.[1] ?? null; return d;
}
