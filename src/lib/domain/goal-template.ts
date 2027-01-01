/** Vorschläge für 2027. Alles ist vor dem Anlegen änderbar; nichts gilt als erledigt. */
export type GoalKind = 'meilensteine' | 'menge' | 'finanziell' | 'gewohnheit' | 'checkliste' | 'manuell' | 'vision' | 'wochenlimit';
export type Draft = { template_key: string; category: string; title: string; description: string; kind: GoalKind; for_user: string | null; per_person: boolean; visibility: 'shared' | 'private'; priority: 1 | 2 | 3; include_in_year: boolean | null; start_date: string; target_date: string; freq: 'taeglich' | 'woechentlich' | 'monatlich' | null; per_freq: number; daily_min: number | null; daily_cap: number | null; starting_value: number; target_value: number | null; unit: string | null; sensitive: boolean; milestones: { title: string; weight: number; due_on?: string | null }[]; links: { source: string; match_text?: string | null; ref_id?: string | null }[]; carried_from?: string | null; share?: boolean };
export const KINDS: Record<GoalKind, string> = { meilensteine: 'Meilensteine', menge: 'Anzahl oder Menge', finanziell: 'Finanzziel', gewohnheit: 'Regelmäßig', checkliste: 'Checkliste', manuell: 'Eigene Einschätzung', vision: 'Langfristige Vision', wochenlimit: 'Wöchentliche Obergrenze' };
export const CATEGORIES = [['liebe', 'Liebe und Familie'], ['finanzen', 'Finanzen und Unternehmertum'], ['religion', 'Religion und Spiritualität'], ['gesundheit', 'Gesundheit und Fitness'], ['entwicklung', 'Persönliche Weiterentwicklung'], ['reisen', 'Reisen und Freizeit'], ['haushalt', 'Haushalt und Organisation']] as const;
export const categoryRows = CATEGORIES.map(([key, name], i) => ({ key, name, position: i + 1 }));
type T = Partial<Draft> & Pick<Draft, 'title' | 'kind'>;
const ms = (...t: string[]) => t.map((title) => ({ title, weight: 1 })), sens = { sensitive: true }, own = { per_person: true };
const weekly = (n: number, unit: string, target: number): Partial<Draft> => ({ freq: 'woechentlich', per_freq: n, target_value: target, unit }), monthly = (n: number, unit: string, target: number): Partial<Draft> => ({ freq: 'monatlich', per_freq: n, target_value: target, unit }), qty = (target: number, unit: string): Partial<Draft> => ({ target_value: target, unit });
const list: [string, T[]][] = [
  ['liebe', [
    { title: 'Unsere Hochzeiten organisieren und feiern', kind: 'meilensteine', priority: 3, milestones: ms('Termine und Orte festlegen', 'Gästeliste abstimmen', 'Budget festlegen', 'Einladungen verschicken', 'Dienstleister buchen', 'Feiern') },
    { title: 'Gemeinsam auf die Familiengründung vorbereiten', kind: 'manuell', ...sens, description: 'In eurem Tempo. Ihr schätzt selbst ein, wie vorbereitet ihr euch fühlt.' },
    { title: 'Familie besuchen', kind: 'menge', ...qty(6, 'Besuche'), links: [{ source: 'aufgabe', match_text: 'familie besuchen' }] },
    { title: 'Familie finanziell unterstützen', kind: 'gewohnheit', ...monthly(1, 'Monatschecks', 12), ...sens },
    { title: 'Finanzielle Freiheit für Melina ermöglichen', kind: 'vision' }, { title: 'Unser erstes Haus gestalten', kind: 'vision' }]],
  ['finanzen', [
    { title: 'Eine Million US-Dollar erreichen', kind: 'vision', ...qty(1_000_000, 'US-Dollar') }, { title: 'Nodrilo weiterentwickeln', kind: 'meilensteine', priority: 2, milestones: ms('Angebot schärfen', 'Website überarbeiten', 'Ersten Auftrag abschließen', 'Abläufe festhalten') },
    { title: 'Zehn zahlende Kunden gewinnen', kind: 'menge', priority: 2, ...qty(10, 'Kunden') }, { title: 'Gemeinsames Budget verwalten', kind: 'gewohnheit', ...monthly(1, 'Monatschecks', 12), links: [{ source: 'aufgabe', match_text: 'budget' }] }]],
  ['religion', [
    { title: 'Regelmäßig beten', kind: 'gewohnheit', freq: 'taeglich', unit: 'Tage', daily_min: 1, ...own, ...sens, description: 'Ein Tag zählt, wenn du ihn selbst als gebetet festhältst. Was „regelmäßig“ bedeutet, legst du fest.' },
    { title: 'Koran lesen', kind: 'gewohnheit', freq: 'taeglich', unit: 'Seiten', daily_min: 2, ...own, ...sens }, { title: 'Mehr über Religion lernen', kind: 'gewohnheit', ...weekly(1, 'Einheiten', 52), ...own, ...sens }, { title: 'Arabisch lernen', kind: 'gewohnheit', ...weekly(3, 'Einheiten', 156), ...own }]],
  ['gesundheit', [
    { title: 'Sport machen', kind: 'gewohnheit', ...weekly(3, 'Trainings', 156), ...own, priority: 2, links: [{ source: 'training' }] }, { title: 'Schwimmen', kind: 'menge', ...qty(24, 'Einheiten'), ...own, links: [{ source: 'schwimmen' }] }, { title: 'Gesundheit verbessern', kind: 'manuell', ...own, ...sens },
    { title: 'Dehnen', kind: 'gewohnheit', freq: 'taeglich', unit: 'Min.', daily_min: 5, daily_cap: 15, ...own, links: [{ source: 'dehnen' }], description: 'Jeden Tag 5 bis höchstens 15 Minuten. Kurze Einheiten zählen zusammen.' }, { title: 'Meal Prep', kind: 'gewohnheit', ...weekly(1, 'Wochen', 48), links: [{ source: 'mealprep' }] }]],
  ['entwicklung', [
    { title: 'Deutschkenntnisse verbessern', kind: 'manuell', ...own }, { title: 'Führerschein abschließen', kind: 'meilensteine', milestones: ms('Unterlagen vollständig', 'Theorieprüfung', 'Praktische Prüfung', 'Führerschein erhalten') }, { title: 'Tanzen lernen', kind: 'menge', ...qty(20, 'Einheiten'), links: [{ source: 'aufgabe', match_text: 'tanzen' }] },
    { title: 'Massage lernen', kind: 'menge', ...qty(6, 'Einheiten') }, { title: 'Reflexionstagebuch', kind: 'gewohnheit', ...weekly(1, 'Einträge', 52), ...own, links: [{ source: 'tagebuch' }] }]],
  ['reisen', [
    { title: 'Gemeinsame Ausflüge', kind: 'wochenlimit', ...qty(4, 'Ausflüge pro Woche'), description: 'Höchstens vier pro Woche, damit Ruhe bleibt. Kein Mindestziel.' }, { title: 'Verreisen', kind: 'menge', ...qty(2, 'Reisen'), links: [{ source: 'reise' }] },
    { title: 'Kinotag', kind: 'menge', ...qty(12, 'Kinobesuche'), links: [{ source: 'aufgabe', match_text: 'kino' }] }, { title: 'Kreativabend', kind: 'menge', ...qty(24, 'Abende'), links: [{ source: 'aufgabe', match_text: 'kreativabend' }] }]],
  ['haushalt', [
    { title: 'Gemeinsam aufräumen', kind: 'gewohnheit', ...weekly(1, 'Einheiten', 52), links: [{ source: 'aufgabe', match_text: 'aufräumen' }] }, { title: 'Aussortieren', kind: 'gewohnheit', ...monthly(1, 'Bereiche', 12), links: [{ source: 'aufgabe', match_text: 'aussortieren' }] }, { title: 'Rucksack vorbereiten', kind: 'checkliste', milestones: ms('Inhalt festlegen', 'Fehlendes besorgen', 'Packen und griffbereit verstauen') }]],
];
export const blankDraft = (year: number): Draft => ({ template_key: '', category: 'liebe', title: '', description: '', kind: 'menge', for_user: null, per_person: false, visibility: 'shared', priority: 1, include_in_year: null, start_date: `${year}-01-01`, target_date: `${year}-12-31`, freq: null, per_freq: 1, daily_min: null, daily_cap: null, starting_value: 0, target_value: null, unit: null, sensitive: false, milestones: [], links: [] });
export const goalTemplate = (year: number): Draft[] => list.flatMap(([category, ts]) => ts.map((t) => ({ category, t }))).map(({ category, t }, i) => ({ ...blankDraft(year), ...t, category, template_key: `vorlage-${String(i + 1).padStart(2, '0')}` }));
