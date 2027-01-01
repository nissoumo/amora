import { beforeAll, describe, expect, it } from 'vitest';
import { admin, anon, couple, person } from './helpers';
let a: Awaited<ReturnType<typeof couple>>;
beforeAll(async () => { a = await couple(); });

describe('Anmeldung und Haushalt', () => {
  it('verweigert öffentliche Registrierung', async () => {
    const { error } = await anon().auth.signUp({ email: 'fremd@oura.test', password: 'Irgendwas-12345' });
    expect(error).toBeTruthy();
  });
  it('verweigert ein drittes Mitglied', async () => {
    const x = await person('dritte@oura.test', 'Dritte');
    const { error } = await admin.from('household_members').insert({ household_id: a.household, user_id: x.id });
    expect(error?.message).toContain('vollständig');
  });
  it('lässt niemanden sich selbst hinzufügen', async () => {
    const x = await person('dritte@oura.test', 'Dritte');
    expect((await x.c.from('household_members').insert({ household_id: a.household, user_id: x.id })).error).toBeTruthy();
    expect((await x.c.from('tasks').select()).data).toEqual([]);
    expect((await x.c.from('tasks').insert({ title: 'Einbruch', household_id: a.household })).error).toBeTruthy();
    expect((await x.c.rpc('create_household', { p_user: x.id, p_name: 'x' })).error).toBeTruthy();
  });
  it('sperrt anonyme Zugriffe', async () => { expect((await anon().from('tasks').select()).error).toBeTruthy(); });
});

describe('Privatsphäre', () => {
  // jede Tabelle mit Sichtbarkeit, damit keine vergessen werden kann
  const rows: Record<string, object> = {
    goals: { title: 'x' }, trips: { title: 'x' }, tasks: { title: 'x' }, reminders: { title: 'x', remind_at: '2027-05-01T10:00:00Z' },
    calendar_events: { title: 'x', start_date: '2027-05-01' }, recipes: { title: 'x' }, shopping_lists: { name: 'x' }, pantry_items: { name: 'x' },
    workout_plans: { name: 'x' }, workout_sessions: { name: 'x' }, fitness_measurements: { weight_kg: 80 }, habits: { name: 'x' }, wishes: { title: 'x' },
    media_items: { drive_id: 'd', item_id: crypto.randomUUID(), name: 'x', kind: 'foto', taken_at: '2027-01-01T00:00:00Z' }, albums: { title: 'x' },
    memory_entries: { month: '2027-01-01', kind: 'moment', body: 'x' }, budgets: { name: 'x', amount: 1 }, expenses: { title: 'x', amount: 1 },
    savings_goals: { title: 'x', target: 1 }, ai_conversations: { title: 'x' }, recurring_rules: { freq: 'daily' }, exercises: { name: 'x', category: 'Brust' },
    wish_collections: { name: 'x' }, meal_plans: { week_start: '2031-01-06' }, recipe_imports: { kind: 'web', status: 'pruefen' }, hero_photos: { storage_path: 'x' }, achievements: { title: 'x', achieved_on: '2027-01-01' }, future_letters: { title: 'x', opens_on: '2099-01-01' },
    attachments: { entity: 'task', entity_id: crypto.randomUUID(), name: 'x', path: crypto.randomUUID(), mime: 'image/png', size: 1 },
  };
  for (const [t, row] of Object.entries(rows)) it(`${t}: Privates bleibt für die andere Person unsichtbar und unveränderbar`, async () => {
    const mine = await a.anis.c.from(t as 'tasks').insert({ ...row, visibility: 'private' } as never).select().single();
    expect(mine.error).toBeNull(); const id = mine.data!.id;
    expect((await a.melina.c.from(t as 'tasks').select().eq('id', id)).data).toEqual([]);
    expect((await a.melina.c.from(t as 'tasks').update({ visibility: 'shared' }).eq('id', id).select()).data).toEqual([]);
    await a.melina.c.from(t as 'tasks').delete().eq('id', id);
    expect((await a.anis.c.from(t as 'tasks').select().eq('id', id)).data).toHaveLength(1);
  });
  it('deckt jede Tabelle mit Sichtbarkeit ab', async () => {
    const src = (await import('node:fs')).readFileSync('src/lib/database.types.ts', 'utf8');
    const all = [...src.matchAll(/^ {6}(\w+): \{\n {8}Row: \{[^\n]*visibility:/gm)].map((m) => m[1]).filter((t) => t !== 'integration_connections');
    expect(all.sort()).toEqual(Object.keys(rows).sort());
  });
  it('Kinddaten privater Datensätze bleiben verborgen', async () => {
    const t = (await a.anis.c.from('tasks').insert({ title: 'geheim', visibility: 'private' }).select().single()).data!;
    await a.anis.c.from('subtasks').insert({ task_id: t.id, title: 'geheimer Schritt' });
    expect((await a.melina.c.from('subtasks').select().eq('task_id', t.id)).data).toEqual([]);
    expect((await a.melina.c.from('subtasks').insert({ task_id: t.id, title: 'x' })).error).toBeTruthy();
    const w = (await a.anis.c.from('workout_sessions').insert({ name: 'Push' }).select().single()).data!;
    expect(w.visibility).toBe('private');
  });
  it('die andere Person kann Gemeinsames bearbeiten, aber nicht privat machen oder übernehmen', async () => {
    const t = (await a.anis.c.from('tasks').insert({ title: 'gemeinsam' }).select().single()).data!;
    expect((await a.melina.c.from('tasks').update({ title: 'neu' }).eq('id', t.id).select()).data).toHaveLength(1);
    expect((await a.melina.c.from('tasks').update({ visibility: 'private' }).eq('id', t.id)).error).toBeTruthy();
    expect((await a.melina.c.from('tasks').update({ owner_id: a.melina.id }).eq('id', t.id)).error).toBeTruthy();
  });
  it('private Aufgaben lösen keine Mitteilung bei der anderen Person aus', async () => {
    const before = (await a.melina.c.from('notifications').select()).data!.length;
    await a.anis.c.from('tasks').insert({ title: 'Überraschung', visibility: 'private', assignee_id: a.melina.id });
    expect((await a.melina.c.from('notifications').select()).data!.length).toBe(before);
    await a.anis.c.from('tasks').insert({ title: 'Blumen gießen', assignee_id: a.melina.id });
    expect((await a.melina.c.from('notifications').select()).data!.length).toBe(before + 1);
    expect((await a.anis.c.from('notifications').select().eq('title', 'Neue Aufgabe für dich').eq('body', 'Blumen gießen')).data).toEqual([]);
  });
  it('Servergeheimnisse und Einstellungen der anderen Person sind nicht lesbar', async () => {
    for (const t of ['integration_secrets', 'rate_limits', 'household_invitations', 'notification_deliveries'] as const) expect((await a.anis.c.from(t).select()).error).toBeTruthy();
    expect((await a.melina.c.from('user_preferences').select()).data!.map((r) => r.user_id)).toEqual([a.melina.id]);
    expect((await a.anis.c.rpc('hit_rate_limit', { p_bucket: 'x', p_window_s: 1, p_max: 1 })).error).toBeTruthy();
    expect((await a.anis.c.rpc('release_account', { p_user: a.melina.id })).error).toBeTruthy();
  });
  it('Gewohnheiten kann man nur für sich selbst abhaken', async () => {
    const h = (await a.anis.c.from('habits').insert({ name: 'Lesen' }).select().single()).data!;
    expect((await a.melina.c.from('habit_logs').insert({ habit_id: h.id, day: '2027-01-01' })).error).toBeNull();
    expect((await a.melina.c.from('habit_logs').insert({ habit_id: h.id, day: '2027-01-02', user_id: a.anis.id })).error).toBeTruthy();
  });
});

describe('Abläufe', () => {
  it('wiederkehrende Aufgabe erzeugt genau einen Folgetermin, Rückgängig entfernt ihn', async () => {
    const r = (await a.anis.c.from('recurring_rules').insert({ freq: 'weekly' }).select().single()).data!;
    const t = (await a.anis.c.from('tasks').insert({ title: 'Meal Prep W', due_date: '2099-01-04', recurring_rule_id: r.id }).select().single()).data!;
    const q = () => a.anis.c.from('tasks').select().eq('title', 'Meal Prep W').order('due_date');
    await a.melina.c.from('tasks').update({ status: 'erledigt' }).eq('id', t.id); await a.melina.c.from('tasks').update({ status: 'erledigt' }).eq('id', t.id);
    let d = (await q()).data!; expect(d.map((x) => x.due_date)).toEqual(['2099-01-04', '2099-01-11']); expect(d[0].completed_by).toBe(a.melina.id);
    await a.anis.c.from('tasks').update({ status: 'offen' }).eq('id', t.id); d = (await q()).data!; expect(d).toHaveLength(1); expect(d[0].completed_at).toBeNull();
  });
  it('Einkaufsliste aus dem Wochenplan ist idempotent und lässt Erledigtes stehen', async () => {
    const l = (await a.anis.c.from('shopping_lists').insert({ name: 'T' }).select().single()).data!;
    const p = (await a.anis.c.from('meal_plans').insert({ week_start: '2030-01-07' }).select().single()).data!;
    const items = [{ name: 'Hähnchen', norm_key: 'hähnchen', quantity: 800, unit: 'g', category: 'Fleisch und Fisch' }, { name: 'Eier', norm_key: 'ei', quantity: 6, unit: 'Stück', category: 'Milchprodukte' }];
    const sync = (i: object[]) => a.melina.c.rpc('sync_meal_plan_shopping', { p_plan: p.id, p_list: l.id, p_items: i as never });
    await sync(items); expect((await sync(items)).data).toBe(2);
    await a.anis.c.from('shopping_items').update({ done: true }).eq('list_id', l.id).eq('norm_key', 'ei');
    await sync([{ ...items[0], quantity: 500 }]);
    const d = (await a.anis.c.from('shopping_items').select().eq('list_id', l.id).order('name')).data!;
    expect(d.map((x) => [x.name, x.quantity, x.done])).toEqual([['Eier', 6, true], ['Hähnchen', 500, false]]);
    expect((await a.anis.c.rpc('finish_shopping', { p_list: l.id, p_to_pantry: true })).data).toBe(1);
    expect((await a.melina.c.from('pantry_items').select().eq('norm_key', 'ei')).data![0].quantity).toBe(6);
  });
  it('Automationen laufen je Zeitfenster einmal, Fehler werden höchstens dreimal versucht', async () => {
    const k = { p_household: a.household, p_job: 'test', p_run: crypto.randomUUID() }; const claim = async () => (await admin.rpc('claim_run', k)).data;
    const id = await claim(); expect(id).toBeTruthy(); expect(await claim()).toBeNull();
    for (const e of [true, true, false]) { await admin.from('automation_runs').update({ status: 'fehler' }).eq('id', id!); expect(!!(await claim())).toBe(e); }
  });
  it('Sparziel summiert Einzahlungen; Meilensteine treiben das Ziel', async () => {
    const s = (await a.anis.c.from('savings_goals').insert({ title: 'Haus', target: 1000 }).select().single()).data!;
    await a.anis.c.from('savings_deposits').insert({ savings_goal_id: s.id, amount: 200 }); await a.melina.c.from('savings_deposits').insert({ savings_goal_id: s.id, amount: 50.5 });
    expect((await a.anis.c.from('savings_goals').select().eq('id', s.id).single()).data!.saved).toBe(250.5);
    const g = (await a.anis.c.from('goals').insert({ title: 'B2' }).select().single()).data!;
    await a.anis.c.from('goal_milestones').insert([{ goal_id: g.id, title: '1', done_at: '2027-01-01' }, { goal_id: g.id, title: '2' }]);
    expect((await a.melina.c.from('goals').select().eq('id', g.id).single()).data!.progress).toBe(50);
  });
});
