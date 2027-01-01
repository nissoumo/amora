'use client';
/** Ein Ort für alle Bearbeitungsformulare. Überall aufrufbar: useEditor().open('task', …) */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Row } from '@/lib/database.types';
import { useMe } from '@/lib/data/me';
import { db, useRows, type T } from '@/lib/data/store';
import { fmt, monday, plus, today } from '@/lib/dates';
import { KIND } from '@/lib/domain/calendar';
import { categorize, CATEGORIES, LOCATIONS, normKey, UNITS } from '@/lib/domain/groceries';
import { PRIORITIES, TASK_CATEGORIES } from '@/lib/domain/tasks';
import { COUNTRY_OPTIONS } from '@/lib/countries';
import { GoalForm } from './goals/form';
import { useOutingLimit } from '@/lib/data/goals';
import { RecordSheet, useRules, type FieldDef, type Values } from './form';
import { TaskExtras, Attachments } from './modules/task-extras';

const pairs = (a: readonly string[]) => a.map((x) => [x, x] as const);
export const GOAL_CATEGORIES = ['Familie', 'Karriere', 'Gesundheit', 'Religion', 'Finanzen', 'Reisen', 'Weiterbildung', 'Persönliche Entwicklung', 'Eigenheim', 'Unternehmertum'];
export const WISH_CATEGORIES = ['Traumhaus', 'Autos', 'Reiseziele', 'Möbel', 'Erlebnisse', 'Anschaffungen', 'Geschenke', 'Projekte', 'Familie'];
export const EXPENSE_CATEGORIES = ['Lebensmittel', 'Wohnen', 'Mobilität', 'Freizeit', 'Restaurant', 'Gesundheit', 'Kleidung', 'Geschenke', 'Hochzeit', 'Reisen', 'Abos', 'Sonstiges'];
export const EXERCISE_CATEGORIES = ['Brust', 'Rücken', 'Schultern', 'Arme', 'Beine', 'Bauch', 'Ausdauer', 'Mobility', 'Stretching'];
export const WISH_STATUS = [['inspiration', 'Inspiration'], ['geplant', 'Geplant'], ['vorbereitung', 'In Vorbereitung'], ['erfuellt', 'Erfüllt']] as const;
const remind = [['0', 'Zum Zeitpunkt'], ['15', '15 Minuten vorher'], ['60', '1 Stunde vorher'], ['180', '3 Stunden vorher'], ['1440', '1 Tag vorher'], ['10080', '1 Woche vorher']] as const;
const vis: FieldDef = { name: 'visibility', label: 'Sichtbarkeit', type: 'visibility' };
const notes = (label = 'Notizen'): FieldDef => ({ name: 'notes', label, type: 'textarea' });

type Kind = 'task' | 'event' | 'shopping' | 'pantry' | 'goal' | 'reflection' | 'habit' | 'wish' | 'trip' | 'activity' | 'expense' | 'budget' | 'saving' | 'deposit' | 'measurement' | 'exercise' | 'reminder' | 'album' | 'moment' | 'list' | 'collection';
type Def = { table: T; one: string; create: string; fields: FieldDef[]; defaults?: () => Values; label?: (v: Values) => string; extras?: (id: string, r: Values) => ReactNode };
const defs: Record<Kind, Def> = {
  task: { table: 'tasks', one: 'Aufgabe', create: 'Neue Aufgabe', defaults: () => ({ category: 'Haushalt', priority: '1' }), fields: [
    { name: 'title', label: 'Was ist zu tun?', required: true }, { name: 'due_date', label: 'Fällig am', type: 'date', half: true }, { name: 'due_time', label: 'Uhrzeit', type: 'time', half: true },
    { name: 'assignee_id', label: 'Für', type: 'assignee', half: true, show: (v) => v.visibility !== 'private' }, { name: 'category', label: 'Kategorie', type: 'select', options: pairs(TASK_CATEGORIES), required: true, half: true },
    { name: 'priority', label: 'Priorität', type: 'segment', options: PRIORITIES }, { name: 'rule', label: 'Wiederholen', type: 'recurrence', show: (v) => !!v.due_date }, { name: 'remind_minutes', label: 'Erinnern', type: 'select', options: remind, show: (v) => !!v.due_date },
    { name: 'description', label: 'Beschreibung', type: 'textarea' }, { name: 'goal_id', label: 'Gehört zum Ziel', type: 'select', options: [] }, vis], extras: (id) => <TaskExtras id={id} /> },
  event: { table: 'calendar_events', one: 'Termin', create: 'Neuer Termin', defaults: () => ({ start_date: today(), kind: 'termin' }), fields: [
    { name: 'title', label: 'Titel', required: true }, { name: 'kind', label: 'Art', type: 'select', required: true, options: ['termin', 'geburtstag', 'jahrestag', 'meilenstein', 'feiertag', 'meal_prep'].map((k) => [k, KIND[k]] as const), half: true }, { name: 'assignee_id', label: 'Für', type: 'assignee', half: true },
    { name: 'start_date', label: 'Beginn', type: 'date', required: true, half: true }, { name: 'start_time', label: 'Uhrzeit', type: 'time', half: true, hint: 'Leer lassen für ganztägig' }, { name: 'end_date', label: 'Ende', type: 'date', half: true }, { name: 'end_time', label: 'Ende Uhrzeit', type: 'time', half: true },
    { name: 'location', label: 'Ort' }, { name: 'rule', label: 'Wiederholen', type: 'recurrence' }, { name: 'remind_minutes', label: 'Erinnern', type: 'select', options: remind }, { name: 'countdown', label: 'Countdown auf der Übersicht', type: 'switch' }, { name: 'is_outing', label: 'Gemeinsamer Ausflug', hint: 'Zählt einmal zur Wochenübersicht', type: 'switch', show: (v) => v.visibility !== 'private' }, { name: 'cancelled', label: 'Abgesagt', type: 'switch', show: (v) => !!v.id || !!v.cancelled }, notes(), vis], extras: (id) => <Attachments entity="event" id={id} /> },
  shopping: { table: 'shopping_items', one: 'Produkt', create: 'Produkt hinzufügen', fields: [
    { name: 'name', label: 'Produkt', required: true }, { name: 'quantity', label: 'Menge', type: 'number', half: true }, { name: 'unit', label: 'Einheit', type: 'select', options: pairs(UNITS), half: true }, { name: 'list_id', label: 'Liste', type: 'select', required: true, options: [] },
    { name: 'category', label: 'Abteilung', type: 'select', options: pairs(CATEGORIES), hint: 'Leer lassen: wird automatisch erkannt' }, { name: 'store', label: 'Geschäft', half: true, suggestions: ['Edeka', 'Rewe', 'Lidl', 'Aldi', 'Kaufland', 'dm', 'Rossmann'] }, { name: 'price', label: 'Preis geschätzt (€)', type: 'number', half: true }, { name: 'note', label: 'Notiz' }, { name: 'image_path', label: 'Produktbild', type: 'image' }] },
  pantry: { table: 'pantry_items', one: 'Vorrat', create: 'Vorrat erfassen', defaults: () => ({ location: 'Vorratsraum', quantity: 1 }), fields: [
    { name: 'name', label: 'Produkt', required: true }, { name: 'quantity', label: 'Menge', type: 'number', required: true, half: true }, { name: 'unit', label: 'Einheit', type: 'select', options: pairs(UNITS), half: true }, { name: 'location', label: 'Ort', type: 'select', options: pairs(LOCATIONS), required: true },
    { name: 'expires_on', label: 'Haltbar bis', type: 'date', half: true }, { name: 'min_stock', label: 'Mindestbestand', type: 'number', half: true }, { name: 'barcode', label: 'Barcode' }, notes(), { name: 'photo_path', label: 'Foto', type: 'image' }] },
  reflection: { table: 'memory_entries', one: 'Reflexion', create: 'Reflexion', defaults: () => ({ kind: 'reflexion', happened_on: today(), visibility: 'private' }), fields: [{ name: 'happened_on', label: 'Tag', type: 'date', required: true }, { name: 'body', label: 'Was beschäftigt dich? Wofür bist du dankbar?', type: 'textarea', required: true }, vis] },
  goal: { table: 'goals', one: 'Ziel', create: 'Neues Ziel', defaults: () => ({ period: 'jahr', category: 'Familie', progress: 0 }), fields: [
    { name: 'title', label: 'Ziel', required: true }, { name: 'cover_path', label: 'Titelbild', type: 'image' }, { name: 'period', label: 'Zeitraum', type: 'select', required: true, half: true, options: [['tag', 'Tagesziel'], ['woche', 'Wochenziel'], ['monat', 'Monatsziel'], ['jahr', 'Jahresziel'], ['leben', 'Lebensziel']] }, { name: 'target_date', label: 'Bis wann', type: 'date', half: true },
    { name: 'category', label: 'Bereich', type: 'select', options: pairs(GOAL_CATEGORIES), required: true, half: true }, { name: 'progress', label: 'Fortschritt (%)', type: 'number', required: true, min: 0, max: 100, half: true, hint: 'Mit Etappen automatisch' }, { name: 'description', label: 'Beschreibung', type: 'textarea' }, { name: 'motivation', label: 'Warum ist euch das wichtig?', type: 'textarea' }, notes(), vis] },
  habit: { table: 'habits', one: 'Gewohnheit', create: 'Neue Gewohnheit', defaults: () => ({ weekly_target: 5 }), fields: [{ name: 'name', label: 'Gewohnheit', required: true, placeholder: 'Abends zehn Seiten lesen' }, { name: 'weekly_target', label: 'Tage pro Woche', type: 'number', required: true, min: 1, max: 7, half: true }, { name: 'remind_time', label: 'Erinnern um', type: 'time', half: true }, vis] },
  wish: { table: 'wishes', one: 'Wunsch', create: 'Neuer Wunsch', defaults: () => ({ status: 'inspiration', category: 'Erlebnisse', priority: '1' }), fields: [
    { name: 'title', label: 'Wunsch', required: true }, { name: 'image_path', label: 'Bild', type: 'image' }, { name: 'category', label: 'Bereich', type: 'select', options: pairs(WISH_CATEGORIES), required: true, half: true }, { name: 'status', label: 'Status', type: 'select', options: WISH_STATUS, required: true, half: true },
    { name: 'price', label: 'Preis geschätzt (€)', type: 'number', half: true }, { name: 'desired_on', label: 'Wunschtermin', type: 'date', half: true }, { name: 'url', label: 'Link', type: 'url' }, { name: 'collection_id', label: 'Sammlung', type: 'select', options: [] }, { name: 'priority', label: 'Priorität', type: 'segment', options: PRIORITIES }, { name: 'description', label: 'Beschreibung', type: 'textarea' }, vis] },
  trip: { table: 'trips', one: 'Reise', create: 'Neue Reise', defaults: () => ({ status: 'geplant' }), fields: [
    { name: 'title', label: 'Name der Reise', required: true }, { name: 'cover_path', label: 'Titelbild', type: 'image' }, { name: 'destination', label: 'Ziel', half: true }, { name: 'country_code', label: 'Land', type: 'select', options: COUNTRY_OPTIONS, half: true }, { name: 'status', label: 'Status', type: 'segment', options: [['traum', 'Traumziel'], ['geplant', 'Geplant'], ['besucht', 'Besucht']] },
    { name: 'start_date', label: 'Von', type: 'date', half: true }, { name: 'end_date', label: 'Bis', type: 'date', half: true }, { name: 'budget', label: 'Budget (€)', type: 'number' }, { name: 'accommodation', label: 'Unterkunft', type: 'textarea' }, notes('Gemeinsame Notizen'), { name: 'is_outing', label: 'Als Ausflug statt als Urlaub zählen', type: 'switch' }, vis], extras: (id) => <Attachments entity="trip" id={id} /> },
  activity: { table: 'trip_activities', one: 'Programmpunkt', create: 'Programmpunkt', fields: [{ name: 'title', label: 'Titel', required: true }, { name: 'kind', label: 'Art', type: 'select', required: true, options: [['aktivitaet', 'Aktivität'], ['flug', 'Flug'], ['unterkunft', 'Unterkunft'], ['transport', 'Transport']] }, { name: 'day', label: 'Tag', type: 'date', half: true }, { name: 'time', label: 'Uhrzeit', type: 'time', half: true }, { name: 'location', label: 'Ort' }, { name: 'booking_ref', label: 'Buchungsnummer', half: true }, { name: 'cost', label: 'Kosten (€)', type: 'number', half: true }, notes()] },
  expense: { table: 'expenses', one: 'Ausgabe', create: 'Neue Ausgabe', defaults: () => ({ spent_on: today(), category: 'Lebensmittel' }), fields: [
    { name: 'amount', label: 'Betrag (€)', type: 'number', required: true, half: true }, { name: 'spent_on', label: 'Datum', type: 'date', required: true, half: true }, { name: 'title', label: 'Wofür?', required: true }, { name: 'category', label: 'Kategorie', type: 'select', options: pairs(EXPENSE_CATEGORIES), required: true, half: true }, { name: 'paid_by', label: 'Bezahlt von', type: 'assignee', half: true },
    { name: 'repeats', label: 'Wiederholt sich', type: 'select', options: [['monatlich', 'Jeden Monat'], ['jaehrlich', 'Jedes Jahr']], half: true }, { name: 'budget_id', label: 'Budget', type: 'select', options: [], half: true }, { name: 'trip_id', label: 'Reise', type: 'select', options: [] }, vis] },
  budget: { table: 'budgets', one: 'Budget', create: 'Neues Budget', fields: [{ name: 'name', label: 'Name', required: true }, { name: 'amount', label: 'Betrag (€)', type: 'number', required: true, half: true }, { name: 'kind', label: 'Art', type: 'select', required: true, half: true, options: [['monat', 'Monatlich'], ['haushalt', 'Haushalt (monatlich)'], ['hochzeit', 'Hochzeit (gesamt)'], ['reise', 'Reise (gesamt)']] }, { name: 'category', label: 'Zählt automatisch Ausgaben aus', type: 'select', options: pairs(EXPENSE_CATEGORIES) }, { name: 'trip_id', label: 'Reise', type: 'select', options: [], show: (v) => v.kind === 'reise' }, vis] },
  saving: { table: 'savings_goals', one: 'Sparziel', create: 'Neues Sparziel', fields: [{ name: 'title', label: 'Wofür spart ihr?', required: true }, { name: 'target', label: 'Zielbetrag (€)', type: 'number', required: true, min: 1, half: true }, { name: 'target_date', label: 'Bis wann', type: 'date', half: true }, { name: 'wish_id', label: 'Gehört zum Wunsch', type: 'select', options: [] }, vis] },
  deposit: { table: 'savings_deposits', one: 'Einzahlung', create: 'Einzahlung', defaults: () => ({ deposited_on: today() }), fields: [{ name: 'amount', label: 'Betrag (€)', type: 'number', required: true, min: -1e9, half: true, hint: 'Negativ für Entnahmen' }, { name: 'deposited_on', label: 'Datum', type: 'date', required: true, half: true }, { name: 'note', label: 'Notiz' }] },
  measurement: { table: 'fitness_measurements', one: 'Messung', create: 'Körpermaße', defaults: () => ({ measured_on: today(), visibility: 'private' }), fields: [{ name: 'measured_on', label: 'Datum', type: 'date', required: true, half: true }, { name: 'weight_kg', label: 'Gewicht (kg)', type: 'number', half: true }, { name: 'waist_cm', label: 'Taille (cm)', type: 'number', half: true }, { name: 'chest_cm', label: 'Brust (cm)', type: 'number', half: true }, { name: 'hip_cm', label: 'Hüfte (cm)', type: 'number', half: true }, { name: 'body_fat', label: 'Körperfett (%)', type: 'number', half: true }, { name: 'photo_path', label: 'Fortschrittsfoto', type: 'image' }, vis] },
  exercise: { table: 'exercises', one: 'Übung', create: 'Neue Übung', fields: [{ name: 'name', label: 'Übung', required: true }, { name: 'category', label: 'Bereich', type: 'select', options: pairs(EXERCISE_CATEGORIES), required: true }, { name: 'is_cardio', label: 'Mit Zeit und Strecke statt Gewicht', type: 'switch' }, notes('Ausführung')] },
  reminder: { table: 'reminders', one: 'Erinnerung', create: 'Erinnern', fields: [] },
  album: { table: 'albums', one: 'Album', create: 'Neues Album', fields: [{ name: 'title', label: 'Titel', required: true }, { name: 'trip_id', label: 'Reise', type: 'select', options: [] }, vis] },
  moment: { table: 'memory_entries', one: 'Eintrag', create: 'Neuer Eintrag', defaults: () => ({ month: `${today().slice(0, 7)}-01`, kind: 'moment' }), fields: [{ name: 'kind', label: 'Art', type: 'select', required: true, options: [['moment', 'Schönster Moment'], ['nachricht', 'Nachricht an dich'], ['ort', 'Besuchter Ort'], ['erfolg', 'Erreicht']] }, { name: 'body', label: 'Text', type: 'textarea', required: true }, vis] },
  list: { table: 'shopping_lists', one: 'Liste', create: 'Neue Liste', fields: [{ name: 'name', label: 'Name', required: true }, { ...vis, hint: 'Private Listen sieht nur ihr selbst, zum Beispiel für Geschenke.' }] },
  collection: { table: 'wish_collections', one: 'Sammlung', create: 'Neue Sammlung', fields: [{ name: 'name', label: 'Name', required: true }, vis] },
};
type Open = (kind: Kind, row?: Values, opts?: { onSaved?: (id: string) => void }) => void;
const Ctx = createContext<Open>(() => {});
export const useEditor = () => useContext(Ctx);

export function EditorHost({ children }: { children: ReactNode }) {
  const [s, set] = useState<{ kind: Kind; row: Values; onSaved?: (id: string) => void } | null>(null);
  const open = useCallback<Open>((kind, row = {}, o) => set({ kind, row, onSaved: o?.onSaved }), []);
  return <Ctx.Provider value={open}>{children}{s?.kind === 'goal' ? <GoalForm key={s.row.id ?? 'neu'} row={s.row} onSaved={s.onSaved} close={() => set(null)} /> : s && <Editor key={`${s.kind}:${s.row.id ?? 'neu'}`} {...s} close={() => set(null)} />}</Ctx.Provider>;
}
function Editor({ kind, row, onSaved, close }: { kind: Kind; row: Values; onSaved?: (id: string) => void; close: () => void }) {
  const outings = useRows('outings', { enabled: kind === 'event' || kind === 'trip' }).rows, limits = useOutingLimit(); const d = defs[kind], { userId } = useMe(), rules = useRules(), isNew = !row.id;
  const need = (t: T) => ({ enabled: d.fields.some((f) => f.name === ({ shopping_lists: 'list_id', goals: 'goal_id', wish_collections: 'collection_id', budgets: 'budget_id', trips: 'trip_id', wishes: 'wish_id' } as Record<string, string>)[t]) });
  const lists = useRows('shopping_lists', need('shopping_lists')).rows, goals = useRows('goals', need('goals')).rows, cols = useRows('wish_collections', need('wish_collections')).rows, budgets = useRows('budgets', need('budgets')).rows, trips = useRows('trips', need('trips')).rows, wishes = useRows('wishes', need('wishes')).rows;
  const fields = useMemo(() => {
    const o: Record<string, (readonly [string, string])[]> = { list_id: [...lists].sort((a, b) => a.position - b.position).map((l) => [l.id, l.name] as const), goal_id: goals.map((g) => [g.id, g.title] as const), collection_id: cols.map((c) => [c.id, c.name] as const), budget_id: budgets.map((b) => [b.id, b.name] as const), trip_id: trips.map((t) => [t.id, t.title] as const), wish_id: wishes.map((w) => [w.id, w.title] as const) };
    // Sichtbarkeit ändert nur, wem der Eintrag gehört (die Datenbank erzwingt das ebenfalls)
    return d.fields.filter((f) => !(f.type === 'visibility' && !isNew && row.owner_id !== userId)).map((f) => (o[f.name] ? { ...f, options: o[f.name] } : f)).filter((f) => !(f.options && !f.options.length && !f.required));
  }, [d, lists, goals, cols, budgets, trips, wishes, isNew, row.owner_id, userId]);
  const initial: Values = { ...(isNew ? d.defaults?.() : {}), ...row, ...(row.priority != null ? { priority: String(row.priority) } : {}), ...(row.remind_minutes != null ? { remind_minutes: String(row.remind_minutes) } : {}), ...(row.recurring_rule_id ? { rule: rules.map.get(row.recurring_rule_id) ?? null } : {}) };
  for (const k of ['due_time', 'start_time', 'end_time', 'remind_time', 'time']) if (initial[k]) initial[k] = String(initial[k]).slice(0, 5);
  const save = (v: Values) => {
    const { rule, ...x } = v; const visibility = x.visibility ?? row.visibility ?? 'shared';
    if ('priority' in x) x.priority = Number(x.priority ?? 1); if ('remind_minutes' in x) x.remind_minutes = x.remind_minutes == null ? null : Number(x.remind_minutes);
    for (const k of ['progress', 'weekly_target']) if (x[k] != null) x[k] = Math.round(x[k]);
    if (kind === 'task' && visibility === 'private') x.assignee_id = userId;
    if (kind === 'task' || kind === 'event') x.recurring_rule_id = rules.save((kind === 'task' && !x.due_date ? null : rule) || null, row.recurring_rule_id, visibility);
    if (kind === 'event' && x.end_date && x.end_date < x.start_date) throw new Error('Das Ende liegt vor dem Beginn.');
    if (kind === 'trip' && x.end_date && x.start_date && x.end_date < x.start_date) throw new Error('Das Ende liegt vor dem Beginn.');
    if ((kind === 'event' || (kind === 'trip' && x.status === 'geplant')) && x.is_outing && !x.cancelled && limits && x.start_date >= today()) { const w = monday(x.start_date), was = outings.find((o) => o.event_id === row.id || o.trip_id === row.id); if (!(was && row.id && monday(was.start_date) === w) && outings.filter((o) => o !== was && o.status !== 'abgesagt' && monday(o.start_date) === w).length >= limits) throw new Error(`Wochenlimit erreicht. Ab Montag, ${fmt(plus(w, 7))}, ist wieder Platz.`); }
    if (kind === 'reflection') x.month = `${x.happened_on.slice(0, 7)}-01`;
    if (kind === 'shopping') { x.category ??= categorize(x.name); x.norm_key = normKey(x.name); }
    if (kind === 'pantry') x.norm_key = normKey(x.name);
    if (isNew) { const keep = Object.fromEntries(Object.entries({ ...d.defaults?.(), ...row }).filter(([k]) => !d.fields.some((f) => f.name === k))); const id = db.insert(d.table, { ...keep, ...x } as never); toast.success(`${d.one} gespeichert`); onSaved?.(id); }
    else { const patch = Object.fromEntries(Object.entries(x).filter(([k, n]) => JSON.stringify(n ?? null) !== JSON.stringify((typeof row[k] === 'string' && /_time$|^time$/.test(k) ? row[k].slice(0, 5) : row[k]) ?? null))); if (Object.keys(patch).length) db.update(d.table, row.id, patch as never); toast.success('Gespeichert'); onSaved?.(row.id); }
  };
  return <RecordSheet open onClose={close} title={isNew ? d.create : `${d.one} bearbeiten`} fields={fields} initial={initial} onSave={save} onDelete={isNew ? undefined : () => db.remove(d.table, row.id, d.one)}>{!isNew && d.extras?.(row.id, row)}</RecordSheet>;
}
export type { Kind };
export const weekOf = monday;
export type AnyRow = Row<'tasks'>;
