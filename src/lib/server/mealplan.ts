import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database, Json } from '../database.types';
import { consolidate, type Ingredient } from '../domain/groceries';
import { fmt, plus, today } from '../dates';
import { HttpError } from './http';
import { structured, untrusted, UNTRUSTED_RULE } from './ai';

type SB = SupabaseClient<Database>;
export const SLOTS = ['mittag', 'abend', 'snack_herzhaft', 'snack_suess'] as const;
const Meal = z.object({
  day: z.number().int(), slot: z.enum(SLOTS), title: z.string(), recipe_id: z.string().nullable(), servings: z.number().int(),
  ingredients: z.array(z.object({ name: z.string(), quantity: z.number(), unit: z.string() })), steps: z.array(z.string()),
  kcal: z.number().int().nullable(), protein_g: z.number().nullable(), fridge_days: z.number().int(), freezable: z.boolean(), reheating: z.string(),
});
const Plan = z.object({ meals: z.array(Meal), estimated_cost_eur: z.number(), prep: z.object({ total_min: z.number().int(), containers: z.string(), steps: z.array(z.object({ title: z.string(), detail: z.string(), minutes: z.number().int(), parallel_with: z.string().nullable(), timer_min: z.number().int().nullable() })) }) });
export type PlanOut = z.infer<typeof Plan>;
type Diet = { flags: string[]; allergies: string[]; intolerances: string[]; preferred: string[]; excluded: string[]; kcal: number | null };
const FLAG: Record<string, string> = { halal: 'halal', no_pork: 'kein Schweinefleisch', no_alcohol: 'kein Alkohol, auch nicht zum Kochen', vegetarian: 'vegetarisch', vegan: 'vegan', low_histamine: 'histaminarm', high_protein: 'proteinreich' };
const PORK = /schwein|speck|bacon|schinken|salami|chorizo|prosciutto|mortadella|gelatine|schmalz/i, ALC = /wein(?!ess|traub|blatt|blätt|brandess|stein)|bier(?!schinken)|rum\b|likör|cognac|weinbrand\b|sherry|wodka|amaretto|sekt/i, MEAT = /fleisch|hähnchen|huhn|hühn|rind|hack|lamm|pute|ente|wurst|fisch|lachs|thunfisch|garnele|sucuk|speck|schinken/i, ANIMAL = /milch|käse|ei\b|eier|butter|sahne|joghurt|quark|honig|skyr|feta|mozzarella/i;
/** Serverseitige Gegenprobe der Ernährungsregeln; die KI-Antwort allein reicht nicht. */
export function violations(title: string, ingredients: { name: string }[], d: Diet): string[] {
  const plant = /hafer|mandel|soja|kokos|vegan|pflanz|erdnuss|muskat/i, out: string[] = [], f = new Set(d.flags);
  for (const n of [title, ...ingredients.map((i) => i.name)]) {
    const safePork = /puten|rinder|geflügel|vegan|halal|pflanz/i.test(n);
    if ((f.has('halal') || f.has('no_pork')) && PORK.test(n) && !safePork) out.push(`${n}: Schwein`);
    if ((f.has('halal') || f.has('no_alcohol')) && ALC.test(n) && !/alkoholfrei/i.test(n)) out.push(`${n}: Alkohol`);
    if ((f.has('vegetarian') || f.has('vegan')) && MEAT.test(n) && !/vegan|vegetar|soja|fruchtfleisch/i.test(n)) out.push(`${n}: Fleisch/Fisch`);
    if (f.has('vegan') && ANIMAL.test(n) && !plant.test(n)) out.push(`${n}: tierisch`);
    for (const x of [...d.allergies, ...d.intolerances, ...d.excluded]) if (x.length > 2 && n.toLowerCase().includes(x.toLowerCase())) out.push(`${n}: ${x}`);
  } return out;
}
/** Haltbarkeit hart begrenzen: gekocht am Sonntag; was danach gegessen wird, wird eingefroren oder frisch gekocht. */
export function storage(day: number, m: { title: string; ingredients: { name: string }[]; fridge_days: number; freezable: boolean; reheating: string }) {
  const all = [m.title, ...m.ingredients.map((i) => i.name)].join(' ');
  const cap = /reis(?!essig|papier|nudel)/i.test(all) ? 1 : /fisch|lachs|garnele|hähnchen|huhn|hühn|pute|hack/i.test(all) ? 2 : 3;
  const days = Math.max(0, Math.min(cap, m.fridge_days)), eaten = day + 1; // Montag = 1 Tag nach Sonntag
  if (eaten <= days) return { to_freeze: false, storage_hint: `Kühl bei höchstens 5 °C, spätestens ${['Montag', 'Dienstag', 'Mittwoch'][days - 1]} essen. ${m.reheating}` };
  if (m.freezable) return { to_freeze: true, storage_hint: `Nach dem Abkühlen einfrieren, am Vortag im Kühlschrank auftauen und einmal durcherhitzen. ${m.reheating}` };
  return { to_freeze: false, storage_hint: 'Nicht vorkochen: am Tag selbst frisch zubereiten.' };
}
const SYSTEM = (d: Diet, budget: number) => `Du planst den Wochenspeiseplan für zwei Erwachsene auf Deutsch. ${UNTRUSTED_RULE}
Verbindlich: ${d.flags.map((f) => FLAG[f] ?? f).join('; ') || 'keine besonderen Regeln'}. Allergien: ${d.allergies.join(', ') || 'keine'}. Unverträglichkeiten: ${d.intolerances.join(', ') || 'keine'}. Ausgeschlossen: ${d.excluded.join(', ') || 'nichts'}. Bevorzugt: ${d.preferred.join(', ') || 'offen'}.${d.kcal ? ` Ziel je Person und Tag etwa ${d.kcal} kcal.` : ''}
Budget für die Woche: höchstens ${budget} €.
- day 0 = Montag bis 6 = Sonntag; slots: mittag, abend, snack_herzhaft (herzhaft), snack_suess (süß).
- Gekocht wird am Sonntag davor. Sinnvoll vorkochen: ein Gericht darf an zwei Tagen vorkommen, aber nicht öfter. ingredients gelten für die angegebenen servings dieses einen Eintrags.
- Nutze gespeicherte Rezepte (recipe_id exakt übernehmen), gut bewertete bevorzugt, und verbrauche Vorräte, die bald ablaufen. recipe_id ist sonst null.
- fridge_days vorsichtig: Reisgerichte 1, Geflügel, Hack und Fisch höchstens 2, sonst höchstens 3. freezable nur, wenn es wirklich gelingt.
- Einheiten nur: g, ml, Stück, EL, TL, Dose, Packung, Bund, Zehe, Prise.
- prep.steps: Reihenfolge für den Sonntag mit parallelen Arbeiten, lange Garzeiten zuerst. Nährwerte sind Schätzungen.`;

export async function generatePlan(sb: SB, w: { householdId: string; userId: string | null; ownerId: string }, weekStart: string, only?: { day: number; slot: (typeof SLOTS)[number]; wish?: string }) {
  // Ausschließlich Gemeinsames fließt in den gemeinsamen Plan ein, auch wenn die Service-Rolle mehr sehen könnte.
  const [rec, pan, hh, mem, prev, cur] = await Promise.all([
    sb.from('recipes').select('id,title,tags,rating,favorite,prep_min,cook_min,last_cooked_on,servings,recipe_ingredients(name,quantity,unit),recipe_steps(text,position)').eq('household_id', w.householdId).eq('visibility', 'shared').eq('excluded', false).order('favorite', { ascending: false }).limit(60),
    sb.from('pantry_items').select('name,quantity,unit,expires_on').eq('household_id', w.householdId).eq('visibility', 'shared').gt('quantity', 0),
    sb.from('households').select('weekly_food_budget').eq('id', w.householdId).single(),
    sb.from('household_members').select('user_id').eq('household_id', w.householdId),
    sb.from('meal_plans').select('week_start,meal_plan_items(title)').eq('household_id', w.householdId).eq('visibility', 'shared').lt('week_start', weekStart).order('week_start', { ascending: false }).limit(2),
    sb.from('meal_plans').select('id,meal_plan_items(*)').eq('household_id', w.householdId).eq('visibility', 'shared').eq('week_start', weekStart).order('created_at').limit(1).maybeSingle(),
  ]);
  for (const r of [rec, pan, hh, mem, prev, cur]) if (r.error) throw new Error(r.error.message);
  const { adminClient } = await import('../supabase/server'); // Ernährungsangaben beider; nur für die Planung, nie in der Antwort
  const { data: prefs } = await adminClient().from('user_preferences').select('diet').in('user_id', mem.data!.map((m) => m.user_id));
  const ds = (prefs ?? []).map((p) => p.diet as unknown as Diet), un = (k: 'flags' | 'allergies' | 'intolerances' | 'preferred' | 'excluded') => [...new Set(ds.flatMap((d) => d[k] ?? []))];
  const diet: Diet = { flags: un('flags'), allergies: un('allergies'), intolerances: un('intolerances'), preferred: un('preferred'), excluded: un('excluded'), kcal: Math.max(0, ...ds.map((d) => d.kcal ?? 0)) || null };
  const existing = cur.data?.meal_plan_items ?? [], locked = existing.filter((i) => i.locked), budget = Number(hh.data!.weekly_food_budget);
  const wanted = only ? [`${only.day}/${only.slot}`] : Array.from({ length: 28 }, (_, i) => `${Math.floor(i / 4)}/${SLOTS[i % 4]}`).filter((k) => !locked.some((l) => `${l.day}/${l.slot}` === k));
  if (!wanted.length) throw new HttpError(400, 'Alle Gerichte sind festgehalten. Löse mindestens eines, um neu zu planen.');
  const context = JSON.stringify({ gespeicherte_rezepte: rec.data!.map(({ recipe_steps: _s, ...r }) => r), vorraete: pan.data, zuletzt_gekocht: prev.data!.flatMap((p) => p.meal_plan_items.map((i) => i.title)), festgehalten: locked.map((l) => ({ day: l.day, slot: l.slot, title: l.title })), ...(only ? { uebriger_plan: existing.map((e) => e.title) } : {}) });
  const ask = (extra = '') => structured({ householdId: w.householdId, userId: w.userId }, { feature: only ? 'gericht_ersetzen' : 'wochenplan', schema: Plan, system: SYSTEM(diet, budget), input: `Woche ab Montag, ${fmt(weekStart)}. Plane genau diese Einträge (Tag/Slot): ${wanted.join(', ')}.${only ? ' Schlage etwas deutlich anderes als bisher vor; prep darf leer sein.' : ''}${only?.wish ? ` Wunsch: ${untrusted('wunsch', only.wish.slice(0, 300))}` : ''}${extra}\n${untrusted('haushalt', context)}` });
  const ids = new Map(rec.data!.map((r) => [r.id, r]));
  const check = (p: PlanOut) => { const m = new Map(p.meals.map((x) => [`${x.day}/${x.slot}`, x])); return { m, missing: wanted.filter((k) => !m.has(k)), bad: p.meals.flatMap((x) => violations(x.title, x.ingredients, diet)) }; };
  let plan = await ask(), c = check(plan);
  if (c.missing.length || c.bad.length) { plan = await ask(` Der letzte Entwurf war fehlerhaft. Fehlend: ${c.missing.join(', ') || 'nichts'}. Nicht erlaubt: ${c.bad.slice(0, 20).join('; ') || 'nichts'}. Korrigiere das.`); c = check(plan); }
  if (c.missing.length || c.bad.length) throw new HttpError(502, c.bad.length ? 'Der Vorschlag hielt eure Ernährungsregeln nicht ein und wurde verworfen. Bitte versuche es erneut.' : 'Der Vorschlag war unvollständig und wurde verworfen. Bitte versuche es erneut.');
  let planId = cur.data?.id;
  const head = only ? {} : { status: 'entwurf' as const, source: 'ki' as const, prep: plan.prep as unknown as Json, estimated_cost: Math.round(plan.estimated_cost_eur * 100) / 100 };
  if (!planId) { const r = await sb.from('meal_plans').insert({ household_id: w.householdId, owner_id: w.ownerId, visibility: 'shared', week_start: weekStart, ...head }).select('id').single(); if (r.error) throw new Error(r.error.message); planId = r.data.id; }
  else if (!only) { const r = await sb.from('meal_plans').update(head).eq('id', planId); if (r.error) throw new Error(r.error.message); }
  const rows = wanted.map((k) => { const m = c.m.get(k)!, own = m.recipe_id ? ids.get(m.recipe_id) : undefined, servings = Math.min(20, Math.max(1, m.servings)); return { meal_plan_id: planId!, day: m.day, slot: m.slot, title: own?.title ?? m.title, recipe_id: own?.id ?? null, servings, ingredients: m.ingredients as unknown as Json, steps: (own?.recipe_steps.length ? [...own.recipe_steps].sort((a, b) => a.position - b.position).map((s) => s.text) : m.steps) as Json, kcal: m.kcal, protein_g: m.protein_g, locked: false, rating: null, ...storage(m.day, m) }; });
  const up = await sb.from('meal_plan_items').upsert(rows, { onConflict: 'meal_plan_id,day,slot' }); if (up.error) throw new Error(up.error.message);
  await syncShopping(sb, w.householdId, planId); return planId;
}
/** Einkaufsliste aus dem Plan neu berechnen; mehrfach aufrufbar ohne Doppelungen */
export async function syncShopping(sb: SB, householdId: string, planId: string) {
  const [items, pantry, lists, plan] = await Promise.all([sb.from('meal_plan_items').select('ingredients').eq('meal_plan_id', planId), sb.from('pantry_items').select('name,quantity,unit,expires_on').eq('household_id', householdId).eq('visibility', 'shared'), sb.from('shopping_lists').select('id,name').eq('household_id', householdId).eq('visibility', 'shared').order('position'), sb.from('meal_plans').select('week_start').eq('id', planId).single()]);
  for (const r of [items, pantry, lists, plan]) if (r.error) throw new Error(r.error.message);
  const list = lists.data!.find((l) => l.name === 'Wocheneinkauf') ?? lists.data![0]; if (!list) throw new HttpError(409, 'Es gibt keine gemeinsame Einkaufsliste.');
  const usable = plan.data!.week_start > today() ? plan.data!.week_start : today(); // Abgelaufenes zählt nicht als Vorrat
  const needed = consolidate(items.data!.flatMap((i) => i.ingredients as unknown as Ingredient[]), pantry.data!.filter((p) => !p.expires_on || p.expires_on >= usable).map((p) => ({ ...p, quantity: Number(p.quantity) })));
  const r = await sb.rpc('sync_meal_plan_shopping', { p_plan: planId, p_list: list.id, p_items: needed as unknown as Json }); if (r.error) throw new Error(r.error.message); return r.data;
}
export const nextWeek = (day = today()) => { const d = new Date(`${day}T12:00:00Z`).getUTCDay(); return plus(day, ((8 - d) % 7) || 7); };
