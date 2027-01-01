-- AMORA · Jahresziele: Zeiträume, Zielwerte, Fortschritt, Verknüpfungen, Rückblicke. Erweitert vorhandene Tabellen, löscht nichts.
alter table public.households alter column onedrive_root set default 'AMORA'; -- bestehende Haushalte behalten ihren Ordner

-- 1. Haushaltsweite Stammdaten -------------------------------------------------
create table public.goal_periods (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default app.my_household() references public.households on delete cascade,
  year int not null check (year between 2000 and 2200),
  title text not null, subtitle text, cover_path text, focal_x smallint not null default 50, focal_y smallint not null default 40,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (household_id, year)
);
create table public.goal_categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default app.my_household() references public.households on delete cascade,
  key text not null, name text not null, position int not null default 0, weight numeric not null default 1 check (weight >= 0 and weight <= 10),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (household_id, key)
);

-- 2. Ziele erweitern -----------------------------------------------------------
alter table public.goals
  add column period_id uuid references public.goal_periods on delete set null,
  add column category_id uuid references public.goal_categories on delete set null,
  add column template_key text,
  add column carried_from uuid references public.goals on delete set null,
  add column kind text not null default 'manuell' check (kind in ('meilensteine','menge','finanziell','gewohnheit','checkliste','manuell','vision','wochenlimit')),
  add column for_user uuid references public.profiles on delete set null,        -- null = beide
  add column per_person boolean not null default false,                          -- jede Person hat eigenen Fortschritt
  add column priority smallint not null default 1 check (priority between 1 and 3),
  add column weight numeric check (weight > 0 and weight <= 100),                -- leer = Gewicht aus der Priorität
  add column start_date date,
  add column freq text check (freq in ('taeglich','woechentlich','monatlich')),
  add column per_freq int not null default 1 check (per_freq between 1 and 50),
  add column daily_min numeric check (daily_min > 0),
  add column daily_cap numeric check (daily_cap > 0),
  add column include_in_year boolean,                                            -- leer = Regel der Zielart
  add column sensitive boolean not null default false,
  add column remind_time time,
  add column archived_at timestamptz,
  add constraint goals_cap check (daily_cap is null or daily_min is null or daily_cap >= daily_min);
create unique index goals_template_once on public.goals (period_id, template_key) where template_key is not null;
create index on public.goals (period_id); create index on public.goals (category_id);
-- Vorhandene Ziele: Art aus den Daten ableiten, erreichten Stand behalten
update public.goals g set kind = case when exists (select 1 from public.goal_milestones m where m.goal_id = g.id) then 'meilensteine' when g.period = 'leben' then 'vision' else 'manuell' end;

alter table public.goal_milestones
  add column weight numeric not null default 1 check (weight > 0 and weight <= 100), add column due_on date,
  add column task_id uuid references public.tasks on delete set null;
create index on public.goal_milestones (task_id) where task_id is not null;

create table public.goal_targets (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references public.goals on delete cascade,
  starting_value numeric not null default 0, target_value numeric, unit text
);
create table public.goal_target_history (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade,
  starting_value numeric, target_value numeric, unit text, changed_by uuid references public.profiles on delete set null
);
create table public.goal_weight_history (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  goal_id uuid references public.goals on delete cascade, category_id uuid references public.goal_categories on delete cascade,
  weight numeric not null, created_at timestamptz not null default now(), check (num_nonnulls(goal_id, category_id) = 1)
);
create table public.goal_pauses (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade, from_day date not null, to_day date, check (to_day is null or to_day >= from_day)
);
create unique index goal_pauses_open on public.goal_pauses (goal_id) where to_day is null;
create table public.goal_participants (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  active boolean not null default true, share boolean not null default false, joint_consent boolean not null default false, unique (goal_id, user_id)
);
create table public.goal_activity_links (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade,
  source text not null check (source in ('training','schwimmen','dehnen','mealprep','reise','sparen','tagebuch','aufgabe')),
  match_text text check (char_length(match_text) between 3 and 60), ref_id uuid
);
create unique index goal_links_once on public.goal_activity_links (goal_id, source, coalesce(match_text,''), coalesce(ref_id,'00000000-0000-0000-0000-000000000000'));
create table public.goal_progress_entries (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  day date not null, amount numeric not null, note text check (char_length(note) <= 2000), media_id uuid references public.media_items on delete set null,
  is_private boolean not null default false,          -- stammt aus Privatem: zählt nur für die eigene Person
  origin text not null default 'manuell' check (origin in ('manuell','timer','auto','import')),
  source text, source_table text, source_id uuid, joint_id uuid,
  check (amount between -1e12 and 1e12)
);
-- Jede Aktivität zählt je Ziel höchstens einmal
create unique index goal_entries_source_once on public.goal_progress_entries (goal_id, source_table, source_id) where source_id is not null;
create unique index goal_entries_joint_once on public.goal_progress_entries (joint_id, user_id) where joint_id is not null;
create index on public.goal_progress_entries (goal_id, day); create index on public.goal_progress_entries (source_table, source_id);
create table public.goal_progress_snapshots (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  period_id uuid not null references public.goal_periods on delete cascade,
  user_id uuid references public.profiles on delete cascade, -- null = gemeinsame Sicht
  day date not null, progress numeric, expected numeric, details jsonb not null, created_at timestamptz not null default now()
);
create unique index goal_snapshots_once on public.goal_progress_snapshots (period_id, day, coalesce(user_id,'00000000-0000-0000-0000-000000000000'));

-- 3. Ausflüge ------------------------------------------------------------------
alter table public.calendar_events add column is_outing boolean not null default false, add column cancelled boolean not null default false;
alter table public.trips add column is_outing boolean not null default false;
create table public.outings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default app.my_household() references public.households on delete cascade,
  title text not null check (char_length(title) between 1 and 200), start_date date not null, end_date date,
  status text not null default 'geplant' check (status in ('geplant','erlebt','abgesagt')),
  event_id uuid unique references public.calendar_events on delete cascade, trip_id uuid unique references public.trips on delete cascade,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (end_date is null or end_date >= start_date)
);
-- Beide tragen denselben Ausflug ein: zählt einmal
create unique index outings_once on public.outings (household_id, start_date, app.norm_key(title)) where status <> 'abgesagt';
create index on public.outings (household_id, start_date);

-- 4. Rückblicke, Erfolge, Briefe -------------------------------------------------
create table public.weekly_reviews (id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households on delete cascade, week_start date not null check (extract(isodow from week_start) = 1),
  stats jsonb not null, text jsonb, note text check (char_length(note) <= 4000), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (household_id, week_start));
create table public.monthly_reviews (id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households on delete cascade, month date not null check (extract(day from month) = 1),
  stats jsonb not null, text jsonb, note text check (char_length(note) <= 4000), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (household_id, month));
create table public.annual_reviews (id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households on delete cascade, year int not null,
  stats jsonb not null, text jsonb, note text check (char_length(note) <= 4000), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (household_id, year));
create table public.achievements (
  id uuid primary key default gen_random_uuid(), goal_id uuid references public.goals on delete set null, subject uuid references public.profiles on delete cascade,
  title text not null, achieved_on date not null, message text check (char_length(message) <= 4000), photo_path text, media_id uuid references public.media_items on delete set null
);
create unique index achievements_once on public.achievements (goal_id, coalesce(subject,'00000000-0000-0000-0000-000000000000')) where goal_id is not null;
create table public.future_letters (id uuid primary key default gen_random_uuid(), title text not null check (char_length(title) between 1 and 200), opens_on date not null, opened_at timestamptz);
create table public.future_letter_bodies (letter_id uuid primary key references public.future_letters on delete cascade, body text not null check (char_length(body) between 1 and 20000));

alter table public.memory_entries drop constraint memory_entries_kind_check, add column happened_on date;
alter table public.memory_entries add constraint memory_entries_kind_check check (kind in ('moment','nachricht','ort','erfolg','zusammenfassung','reflexion'));
alter table public.meal_plans add column prepped_on date;
alter table public.attachments drop constraint attachments_entity_check;
alter table public.attachments add constraint attachments_entity_check check (entity in ('task','event','trip','goal'));

-- 5. Zugriff --------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['achievements','future_letters'] loop
    execute format($f$alter table public.%1$I add column household_id uuid not null default app.my_household() references public.households on delete cascade, add column owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
      add column visibility text not null default 'shared' check (visibility in ('private','shared')), add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()$f$, t);
    execute format('create index on public.%I (household_id, visibility)', t);
    execute format('create trigger guard before update on public.%I for each row execute function app.guard_owned()', t);
    execute format('create policy lesen on public.%I for select to authenticated using (household_id = (select app.my_household()) and (visibility = ''shared'' or owner_id = (select auth.uid())))', t);
    execute format('create policy anlegen on public.%I for insert to authenticated with check (household_id = (select app.my_household()) and owner_id = (select auth.uid()))', t);
    execute format('create policy aendern on public.%I for update to authenticated using (household_id = (select app.my_household()) and (visibility = ''shared'' or owner_id = (select auth.uid()))) with check (household_id = (select app.my_household()) and (visibility = ''shared'' or owner_id = (select auth.uid())))', t);
    execute format('create policy loeschen on public.%I for delete to authenticated using (household_id = (select app.my_household()) and (visibility = ''shared'' or owner_id = (select auth.uid())))', t);
  end loop;
  foreach t in array array['goal_periods','goal_categories','outings'] loop
    execute format('create policy haushalt on public.%I for all to authenticated using (household_id = (select app.my_household())) with check (household_id = (select app.my_household()))', t);
  end loop;
  foreach t in array array['weekly_reviews','monthly_reviews','annual_reviews'] loop
    execute format('create policy lesen on public.%I for select to authenticated using (household_id = (select app.my_household()))', t);
    execute format('create policy notiz on public.%I for update to authenticated using (household_id = (select app.my_household())) with check (household_id = (select app.my_household()))', t);
  end loop;
  foreach t in array array['goal_targets','goal_pauses','goal_activity_links'] loop
    execute format('create policy ueber_ziel on public.%I for all to authenticated using (exists (select 1 from public.goals p where p.id = goal_id)) with check (exists (select 1 from public.goals p where p.id = goal_id))', t);
  end loop;
  foreach t in array array['goal_targets','goal_target_history','goal_pauses','goal_participants','goal_activity_links','goal_progress_entries'] loop
    execute format('alter table public.%I add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()', t);
  end loop;
  foreach t in array array['goal_periods','goal_categories','goal_targets','goal_target_history','goal_weight_history','goal_pauses','goal_participants','goal_activity_links','goal_progress_entries','goal_progress_snapshots','outings',
    'weekly_reviews','monthly_reviews','annual_reviews','achievements','future_letters','future_letter_bodies'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'updated_at') then execute format('create trigger touch before update on public.%I for each row execute function app.touch()', t); end if;
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and t <> 'future_letter_bodies' then execute format('alter publication supabase_realtime add table public.%I', t); end if;
  end loop;
  foreach t in array array['weekly_reviews','monthly_reviews','annual_reviews'] loop
    execute format('revoke insert, update, delete on public.%I from authenticated', t); execute format('grant update (note) on public.%I to authenticated', t);
  end loop;
end $$;
revoke insert, update, delete on public.goal_target_history, public.goal_weight_history, public.goal_progress_snapshots from authenticated;
create policy lesen on public.goal_target_history for select to authenticated using (exists (select 1 from public.goals p where p.id = goal_id));
create policy lesen on public.goal_weight_history for select to authenticated using (household_id = (select app.my_household()) and (goal_id is null or exists (select 1 from public.goals p where p.id = goal_id)));
create policy lesen on public.goal_progress_snapshots for select to authenticated using (household_id = (select app.my_household()) and (user_id is null or user_id = (select auth.uid())));
create policy lesen on public.goal_participants for select to authenticated using (exists (select 1 from public.goals p where p.id = goal_id));
create policy eigene on public.goal_participants for all to authenticated using (user_id = (select auth.uid()) and exists (select 1 from public.goals p where p.id = goal_id)) with check (user_id = (select auth.uid()) and exists (select 1 from public.goals p where p.id = goal_id));
-- Einträge: eigene immer; fremde nur, wenn nicht privat und (gemeinsamer Zähler oder ausdrücklich geteilt)
create policy lesen on public.goal_progress_entries for select to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and (goal_progress_entries.user_id = (select auth.uid())
  or (not goal_progress_entries.is_private and (not g.per_person or exists (select 1 from public.goal_participants p where p.goal_id = g.id and p.user_id = goal_progress_entries.user_id and p.share))))));
create policy anlegen on public.goal_progress_entries for insert to authenticated with check (user_id = (select auth.uid()) and source_id is null and joint_id is null and origin <> 'auto' and exists (select 1 from public.goals g where g.id = goal_id));
create policy aendern on public.goal_progress_entries for update to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and (goal_progress_entries.user_id = (select auth.uid()) or (not goal_progress_entries.is_private and not g.per_person))))
  with check (exists (select 1 from public.goals g where g.id = goal_id and (goal_progress_entries.user_id = (select auth.uid()) or (not goal_progress_entries.is_private and not g.per_person))));
create policy loeschen on public.goal_progress_entries for delete to authenticated using (exists (select 1 from public.goals g where g.id = goal_id and (goal_progress_entries.user_id = (select auth.uid()) or (not goal_progress_entries.is_private and not g.per_person))));
-- Briefe: der Text bleibt bis zum gewählten Tag auch technisch verschlossen, für beide
create policy am_tag on public.future_letter_bodies for select to authenticated using (exists (select 1 from public.future_letters l where l.id = letter_id and l.opens_on <= (now() at time zone 'Europe/Berlin')::date));
create policy schreiben on public.future_letter_bodies for insert to authenticated with check (exists (select 1 from public.future_letters l where l.id = letter_id and l.owner_id = (select auth.uid())));
revoke update, delete on public.future_letter_bodies from authenticated;

-- 6. Trigger ---------------------------------------------------------------------
-- Meilensteine gewichtet; andere Zielarten rechnet src/lib/domain/goals.ts aus den Einträgen
create or replace function app.goal_progress() returns trigger language plpgsql security definer set search_path = '' as $$
declare g uuid := coalesce(new.goal_id, old.goal_id); total numeric; fertig numeric;
begin
  select coalesce(sum(weight),0), coalesce(sum(weight) filter (where done_at is not null),0) into total, fertig from public.goal_milestones where goal_id = g;
  update public.goals set progress = case when total = 0 then 0 else round(100.0 * fertig / total) end,
    completed_at = case when total > 0 and fertig = total then coalesce(completed_at, now()) else null end
    where id = g and (kind = 'meilensteine' or (kind = 'checkliste') or (kind = 'manuell' and period_id is null and total > 0));
  return null;
end $$;
create function app.goal_target_log() returns trigger language plpgsql security definer set search_path = '' as $$
begin if (old.starting_value, old.target_value, old.unit) is distinct from (new.starting_value, new.target_value, new.unit) then
  insert into public.goal_target_history (goal_id, starting_value, target_value, unit, changed_by) values (old.goal_id, old.starting_value, old.target_value, old.unit, (select auth.uid())); end if; return null; end $$;
create trigger verlauf after update on public.goal_targets for each row execute function app.goal_target_log();
create function app.goal_weight_log() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'goals' then
    if coalesce(old.weight, old.priority) is distinct from coalesce(new.weight, new.priority) then insert into public.goal_weight_history (household_id, goal_id, weight) values (old.household_id, old.id, coalesce(old.weight, old.priority)); end if;
  elsif old.weight is distinct from new.weight then insert into public.goal_weight_history (household_id, category_id, weight) values (old.household_id, old.id, old.weight); end if;
  return null; end $$;
create trigger gewicht after update of weight, priority on public.goals for each row execute function app.goal_weight_log();
create trigger gewicht after update of weight on public.goal_categories for each row execute function app.goal_weight_log();
create function app.letter_sealed() returns trigger language plpgsql set search_path = '' as $$ begin if new.opens_on is distinct from old.opens_on then raise exception 'Das Öffnungsdatum eines Briefs steht fest' using errcode = '42501'; end if; return new; end $$;
create trigger versiegelt before update on public.future_letters for each row execute function app.letter_sealed();
-- Verknüpfungen eines Eintrags sind unveränderlich
create function app.entry_guard() returns trigger language plpgsql set search_path = '' as $$
begin if (select auth.uid()) is not null and current_user = 'authenticated' and (new.goal_id, new.user_id, new.source_table, new.source_id, new.joint_id, new.origin) is distinct from (old.goal_id, old.user_id, old.source_table, old.source_id, old.joint_id, old.origin) then raise exception 'Diese Angaben sind unveränderlich' using errcode = '42501'; end if; return new; end $$;
create trigger guard before update on public.goal_progress_entries for each row execute function app.entry_guard();

-- Eine Aktivität mit allen passenden Zielen abgleichen: anlegen, ändern oder zurücknehmen
create function app.goal_sync(p_table text, p_id uuid, p_house uuid, p_user uuid, p_day date, p_keys text[], p_qty numeric, p_private boolean, p_active boolean, p_text text, p_ref uuid, p_goal uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare hits uuid[];
begin
  if p_active and p_user is not null and p_day is not null then
    select coalesce(array_agg(distinct g.id), '{}') into hits from public.goals g join public.goal_activity_links l on l.goal_id = g.id left join public.goal_periods y on y.id = g.period_id
      where g.household_id = p_house and g.archived_at is null and l.source = any(p_keys) and (g.visibility = 'shared' or g.owner_id = p_user) and (g.for_user is null or g.for_user = p_user)
        and p_day >= coalesce(g.start_date, make_date(y.year,1,1), p_day) and p_day <= coalesce(make_date(y.year,12,31), p_day) and (l.ref_id is null or l.ref_id = p_ref)
        and case when l.source = 'aufgabe' then g.id = p_goal or (l.match_text is not null and strpos(lower(p_text), lower(l.match_text)) > 0) else l.match_text is null or strpos(lower(p_text), lower(l.match_text)) > 0 end;
  else hits := '{}'; end if;
  delete from public.goal_progress_entries where source_table = p_table and source_id = p_id and goal_id <> all(hits);
  -- Bei Zielen mit eigenem Fortschritt entscheidet allein die Freigabe der Person; sonst bleibt Privates privat
  insert into public.goal_progress_entries (goal_id, user_id, day, amount, is_private, origin, source, source_table, source_id)
    select g.id, p_user, p_day, p_qty, p_private and not g.per_person, 'auto', p_keys[1], p_table, p_id from public.goals g where g.id = any(hits)
    on conflict (goal_id, source_table, source_id) where source_id is not null do update set day = excluded.day, amount = excluded.amount, is_private = excluded.is_private, user_id = excluded.user_id, source = excluded.source;
end $$;
revoke all on function app.goal_sync(text,uuid,uuid,uuid,date,text[],numeric,boolean,boolean,text,uuid,uuid) from public;

create function app.sync_activity(t text, r jsonb, alive boolean) returns void language plpgsql security definer set search_path = '' as $$
declare h uuid := (r->>'household_id')::uuid; o uuid := (r->>'owner_id')::uuid; i uuid := (r->>'id')::uuid; priv boolean := r->>'visibility' = 'private'; s record;
begin
  if t = 'workout_sessions' then
    perform app.goal_sync(t, i, h, o, ((r->>'started_at')::timestamptz at time zone 'Europe/Berlin')::date, case when r->>'name' ~* 'dehn' then array['dehnen'] when r->>'name' ~* 'schwimm' then array['schwimmen','training'] else array['training'] end,
      case when r->>'name' ~* 'dehn' then coalesce((r->>'duration_min')::numeric,0) else 1 end, priv, alive and r->>'finished_at' is not null, r->>'name', null, null);
  elsif t = 'meal_plans' then perform app.goal_sync(t, i, h, o, (r->>'prepped_on')::date, array['mealprep'], 1, priv, alive and r->>'prepped_on' is not null, 'Meal Prep', null, null);
  elsif t = 'trips' then perform app.goal_sync(t, i, h, o, coalesce((r->>'end_date')::date, (r->>'start_date')::date), array['reise'], 1, priv, alive and r->>'status' = 'besucht' and not (r->>'is_outing')::boolean, r->>'title', null, null);
  elsif t = 'memory_entries' then perform app.goal_sync(t, i, h, o, coalesce((r->>'happened_on')::date, (r->>'month')::date), array['tagebuch'], 1, priv, alive and r->>'kind' = 'reflexion', '', null, null);
  elsif t = 'tasks' then perform app.goal_sync(t, i, h, coalesce((r->>'completed_by')::uuid, o), ((r->>'completed_at')::timestamptz at time zone 'Europe/Berlin')::date, array['aufgabe'], 1, priv, alive and r->>'status' = 'erledigt', r->>'title', null, (r->>'goal_id')::uuid);
  elsif t = 'savings_deposits' then
    select household_id, owner_id, visibility into s from public.savings_goals where id = (r->>'savings_goal_id')::uuid;
    if not found then delete from public.goal_progress_entries where source_table = t and source_id = i; return; end if;
    perform app.goal_sync(t, i, s.household_id, s.owner_id, (r->>'deposited_on')::date, array['sparen'], (r->>'amount')::numeric, s.visibility = 'private', alive, '', (r->>'savings_goal_id')::uuid, null);
  end if;
end $$;
revoke all on function app.sync_activity(text,jsonb,boolean) from public;
create function app.activity_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform app.sync_activity(tg_table_name, to_jsonb(case when tg_op = 'DELETE' then old else new end), tg_op <> 'DELETE'); return null; end $$;
do $$ declare t text; begin foreach t in array array['workout_sessions','meal_plans','trips','memory_entries','tasks','savings_deposits'] loop
  execute format('create trigger ziele after insert or update or delete on public.%I for each row execute function app.activity_changed()', t); end loop; end $$;
-- Neue Verknüpfung zählt bereits erfasste Aktivitäten des Zeitraums mit; entfernte nimmt sie zurück
create function app.link_changed() returns trigger language plpgsql security definer set search_path = '' as $$
declare h uuid; t text; x jsonb; src text := coalesce(new.source, old.source); gid uuid := coalesce(new.goal_id, old.goal_id);
begin
  select household_id into h from public.goals where id = gid; if h is null then return null; end if;
  t := case src when 'mealprep' then 'meal_plans' when 'reise' then 'trips' when 'sparen' then 'savings_deposits' when 'tagebuch' then 'memory_entries' when 'aufgabe' then 'tasks' else 'workout_sessions' end;
  for x in execute format('select to_jsonb(a) from public.%I a where %s', t, case when t = 'savings_deposits' then 'exists (select 1 from public.savings_goals s where s.id = a.savings_goal_id and s.household_id = $1)' else 'a.household_id = $1' end) using h loop perform app.sync_activity(t, x, true); end loop;
  return null;
end $$;
create trigger abgleich after insert or update or delete on public.goal_activity_links for each row execute function app.link_changed();

-- Erledigte Aufgabe hakt den verknüpften Meilenstein ab, Wiederöffnen nimmt ihn zurück
create function app.task_milestone() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.status is distinct from old.status then
  update public.goal_milestones m set done_at = case when new.status = 'erledigt' then coalesce(m.done_at, now()) else null end from public.goals g where m.task_id = new.id and g.id = m.goal_id and g.household_id = new.household_id; end if; return null; end $$;
create trigger meilenstein after update on public.tasks for each row execute function app.task_milestone();

-- Ausflüge: Termin- und Reisekennung bleiben stabil
create function app.outing_source() returns trigger language plpgsql security definer set search_path = '' as $$
declare st text; e date;
begin begin
  if tg_table_name = 'calendar_events' then
    if not new.is_outing or new.visibility = 'private' then delete from public.outings where event_id = new.id; return null; end if;
    st := case when new.cancelled then 'abgesagt' end; e := new.end_date;
    insert into public.outings (household_id, title, start_date, end_date, status, event_id) values (new.household_id, left(new.title,200), new.start_date, e, coalesce(st,'geplant'), new.id)
      on conflict (event_id) do update set title = excluded.title, start_date = excluded.start_date, end_date = excluded.end_date, status = case when st is not null then st when public.outings.status = 'abgesagt' then 'geplant' else public.outings.status end;
  else
    if not new.is_outing or new.visibility = 'private' or new.start_date is null or new.status = 'traum' then delete from public.outings where trip_id = new.id; return null; end if;
    insert into public.outings (household_id, title, start_date, end_date, status, trip_id) values (new.household_id, left(new.title,200), new.start_date, new.end_date, case new.status when 'besucht' then 'erlebt' else 'geplant' end, new.id)
      on conflict (trip_id) do update set title = excluded.title, start_date = excluded.start_date, end_date = excluded.end_date, status = excluded.status;
  end if;
  exception when unique_violation then null; end; -- derselbe Ausflug ist schon eingetragen: Termin bleibt, gezählt wird einmal
  return null;
end $$;
create trigger ausflug after insert or update on public.calendar_events for each row execute function app.outing_source();
create trigger ausflug after insert or update on public.trips for each row execute function app.outing_source();
-- Obergrenze nur für neue Planung. Die Sperre auf den Haushalt macht gleichzeitige Zusagen sicher.
create function app.outing_limit() returns trigger language plpgsql security definer set search_path = '' as $$
declare lim int; n int; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  if new.status <> 'geplant' or new.start_date < heute then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'geplant' and date_trunc('week', old.start_date) = date_trunc('week', new.start_date) then return new; end if;
  perform 1 from public.households where id = new.household_id for no key update; -- verträgt sich mit den Fremdschlüssel-Sperren, sonst blockieren sich gleichzeitige Termine
  select max(t.target_value)::int into lim from public.goals g join public.goal_targets t on t.goal_id = g.id where g.household_id = new.household_id and g.kind = 'wochenlimit' and g.archived_at is null and g.visibility = 'shared';
  if lim is null then return new; end if;
  select count(*) into n from public.outings where household_id = new.household_id and id <> new.id and status <> 'abgesagt' and date_trunc('week', start_date) = date_trunc('week', new.start_date);
  if n >= lim then raise exception 'Wochenlimit erreicht: In dieser Woche sind schon % Ausflüge vorgesehen.', n using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger wochenlimit before insert or update on public.outings for each row execute function app.outing_limit();

-- 7. Funktionen für die App --------------------------------------------------------
-- Jahr einrichten oder ins nächste Jahr übernehmen. Mehrfach aufrufbar, vorhandene Ziele bleiben unberührt.
create function public.setup_goal_year(p_year int, p_title text, p_subtitle text, p_categories jsonb, p_goals jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare p uuid; g jsonb; gid uuid; c uuid;
begin
  insert into public.goal_periods (year, title, subtitle) values (p_year, p_title, p_subtitle) on conflict (household_id, year) do nothing;
  select id into p from public.goal_periods where year = p_year;
  insert into public.goal_categories (key, name, position) select x->>'key', x->>'name', (x->>'position')::int from jsonb_array_elements(p_categories) x on conflict (household_id, key) do nothing;
  for g in select * from jsonb_array_elements(p_goals) loop
    select id into c from public.goal_categories where key = g->>'category'; gid := null;
    insert into public.goals (period_id, category_id, category, template_key, carried_from, title, description, kind, for_user, per_person, visibility, priority, include_in_year, start_date, target_date, freq, per_freq, daily_min, daily_cap, sensitive)
      values (p, c, coalesce((select name from public.goal_categories where id = c), 'Persönliche Entwicklung'), g->>'template_key', (g->>'carried_from')::uuid, g->>'title', g->>'description', g->>'kind', (g->>'for_user')::uuid, coalesce((g->>'per_person')::boolean, false),
        coalesce(g->>'visibility','shared'), coalesce((g->>'priority')::int,1), (g->>'include_in_year')::boolean, (g->>'start_date')::date, (g->>'target_date')::date, g->>'freq', coalesce((g->>'per_freq')::int,1), (g->>'daily_min')::numeric, (g->>'daily_cap')::numeric, coalesce((g->>'sensitive')::boolean,false))
      on conflict (period_id, template_key) where template_key is not null do nothing returning id into gid;
    if gid is null then continue; end if;
    insert into public.goal_targets (goal_id, starting_value, target_value, unit) values (gid, coalesce((g->>'starting_value')::numeric,0), (g->>'target_value')::numeric, g->>'unit');
    insert into public.goal_milestones (goal_id, title, weight, position, due_on) select gid, m->>'title', coalesce((m->>'weight')::numeric,1), o, (m->>'due_on')::date from jsonb_array_elements(coalesce(g->'milestones','[]')) with ordinality x(m,o);
    if (g->>'per_person')::boolean then insert into public.goal_participants (goal_id, share, joint_consent) values (gid, coalesce((g->>'share')::boolean,false), coalesce((g->>'joint_consent')::boolean,false)); end if;
    insert into public.goal_activity_links (goal_id, source, match_text, ref_id) select gid, l->>'source', l->>'match_text', (l->>'ref_id')::uuid from jsonb_array_elements(coalesce(g->'links','[]')) l;
  end loop; return p;
end $$;
-- Gemeinsame Einheit für beide, nur mit Einwilligung der anderen Person
create function public.log_joint_session(p_goal uuid, p_day date, p_amount numeric, p_joint uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); h uuid := app.my_household(); o uuid;
begin
  if p_amount is null or p_amount <= 0 or p_amount > 1440 or p_day > (now() at time zone 'Europe/Berlin')::date then raise exception 'Ungültige Angabe' using errcode = '22023'; end if;
  if h is null or not exists (select 1 from public.goals where id = p_goal and household_id = h and visibility = 'shared' and per_person) then raise exception 'Ziel nicht gefunden' using errcode = 'P0002'; end if;
  select p.user_id into o from public.goal_participants p join public.household_members m on m.user_id = p.user_id and m.household_id = h where p.goal_id = p_goal and p.user_id <> me and p.active and p.joint_consent;
  if o is null then raise exception 'Die andere Person hat gemeinsamen Einträgen noch nicht zugestimmt' using errcode = '42501'; end if;
  insert into public.goal_progress_entries (goal_id, user_id, day, amount, origin, joint_id) values (p_goal, me, p_day, p_amount, 'timer', p_joint), (p_goal, o, p_day, p_amount, 'timer', p_joint) on conflict (joint_id, user_id) where joint_id is not null do nothing;
end $$;
create function public.write_letter(p_title text, p_body text, p_opens date, p_visibility text) returns uuid language plpgsql security invoker set search_path = '' as $$
declare l uuid := gen_random_uuid();
begin if p_opens <= (now() at time zone 'Europe/Berlin')::date then raise exception 'Bitte wähle ein Datum in der Zukunft' using errcode = '22023'; end if;
  insert into public.future_letters (id, title, opens_on, visibility) values (l, p_title, p_opens, p_visibility); insert into public.future_letter_bodies values (l, p_body); return l; end $$;
create function public.share_achievement(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare a record;
begin select x.*, coalesce(g.sensitive,false) s into a from public.achievements x left join public.goals g on g.id = x.goal_id where x.id = p_id and x.household_id = app.my_household() and x.visibility = 'shared' and coalesce(g.visibility,'shared') = 'shared';
  if found then perform app.notify_partner(a.household_id, (select auth.uid()), 'erfolge', 'Das haben wir geschafft', case when a.s then 'Ein persönliches Ziel ist erreicht.' else a.title end, '/ziele?ansicht=geschafft', 'erfolg:' || a.id); end if; end $$;
revoke all on function public.setup_goal_year(int,text,text,jsonb,jsonb), public.log_joint_session(uuid,date,numeric,uuid), public.write_letter(text,text,date,text), public.share_achievement(uuid) from public, anon;
grant execute on function public.setup_goal_year(int,text,text,jsonb,jsonb), public.log_joint_session(uuid,date,numeric,uuid), public.write_letter(text,text,date,text), public.share_achievement(uuid) to authenticated, service_role;

-- Kontolöschung: gemeinsame Zähler behalten ihren Stand
create or replace function public.release_account(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h uuid; partner uuid; t text;
begin
  select household_id into h from public.household_members where user_id = p_user;
  select user_id into partner from public.household_members where household_id = h and user_id <> p_user;
  if partner is null then delete from public.households where id = h; return; end if;
  update public.goal_progress_entries e set user_id = partner from public.goals g where g.id = e.goal_id and e.user_id = p_user and not e.is_private and not g.per_person and g.visibility = 'shared';
  for t in select c.table_name from information_schema.columns c where c.table_schema = 'public' and c.column_name = 'visibility' loop
    execute format('delete from public.%I where owner_id = $1 and visibility = ''private''', t) using p_user;
    execute format('update public.%I set owner_id = $2 where owner_id = $1', t) using p_user, partner;
  end loop;
  update public.household_members set role = 'owner' where user_id = partner;
end $$;
