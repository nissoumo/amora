-- OURA · Eigentum, Sichtbarkeit, Trigger, Indizes und Row Level Security
-- Ausdrückliche Rechte: neue Supabase-Projekte vergeben sie nicht mehr in jedem Fall automatisch. Die Zeilen schützt RLS.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

do $$
declare
  t text; c record;
  owned text[] := array['recurring_rules','goals','trips','tasks','reminders','calendar_events','attachments','meal_plans','recipes',
    'recipe_imports','shopping_lists','pantry_items','exercises','workout_plans','workout_sessions','fitness_measurements','habits',
    'wish_collections','wishes','media_items','albums','memory_entries','budgets','expenses','savings_goals','hero_photos',
    'integration_connections','ai_conversations'];
  private_default text[] := array['workout_plans','workout_sessions','fitness_measurements','ai_conversations','reminders','recipe_imports'];
  always_private text[] := array['ai_conversations'];
begin
  -- 1. Datensätze mit eigener Sichtbarkeit
  foreach t in array owned loop
    execute format($f$
      alter table public.%1$I
        add column household_id uuid not null default app.my_household() references public.households on delete cascade,
        add column owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
        add column visibility text not null default %2$L check (visibility in ('private','shared')),
        add column created_at timestamptz not null default now(),
        add column updated_at timestamptz not null default now()$f$,
      t, case when t = any(private_default) then 'private' else 'shared' end);
    execute format('create index on public.%I (household_id, visibility)', t);
    execute format('create index on public.%I (owner_id)', t);
    execute format('create trigger touch before update on public.%I for each row execute function app.touch()', t);
    execute format('create trigger guard before update on public.%I for each row execute function app.guard_owned()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format($f$create policy lesen on public.%I for select to authenticated
      using (household_id = (select app.my_household()) and (visibility = 'shared' or owner_id = (select auth.uid())))$f$, t);
    execute format($f$create policy anlegen on public.%I for insert to authenticated
      with check (household_id = (select app.my_household()) and owner_id = (select auth.uid()))$f$, t);
    execute format($f$create policy aendern on public.%I for update to authenticated
      using (household_id = (select app.my_household()) and (visibility = 'shared' or owner_id = (select auth.uid())))
      with check (household_id = (select app.my_household()) and (visibility = 'shared' or owner_id = (select auth.uid())))$f$, t);
    execute format($f$create policy loeschen on public.%I for delete to authenticated
      using (household_id = (select app.my_household()) and (visibility = 'shared' or owner_id = (select auth.uid())))$f$, t);
  end loop;
  foreach t in array always_private loop
    execute format('alter table public.%I add constraint always_private check (visibility = ''private'')', t);
  end loop;

  -- 2. Kindtabellen: erben den Zugriff vom Elterndatensatz. Die Unterabfrage unterliegt selbst der RLS des Elterndatensatzes.
  for c in select * from (values
    ('goal_milestones','goal_id','goals'),('trip_activities','trip_id','trips'),('packing_items','trip_id','trips'),
    ('subtasks','task_id','tasks'),('task_comments','task_id','tasks'),('recipe_ingredients','recipe_id','recipes'),
    ('recipe_steps','recipe_id','recipes'),('meal_plan_items','meal_plan_id','meal_plans'),('shopping_items','list_id','shopping_lists'),
    ('workout_plan_exercises','plan_id','workout_plans'),('exercise_sets','session_id','workout_sessions'),('habit_logs','habit_id','habits'),
    ('album_media','album_id','albums'),('savings_deposits','savings_goal_id','savings_goals'),('ai_messages','conversation_id','ai_conversations')
  ) v(child, fk, parent) loop
    execute format('alter table public.%I add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()', c.child);
    execute format('create index on public.%I (%I)', c.child, c.fk);
    execute format('create trigger touch before update on public.%I for each row execute function app.touch()', c.child);
    execute format('alter table public.%I enable row level security', c.child);
    execute format('create policy lesen on public.%1$I for select to authenticated using (exists (select 1 from public.%3$I p where p.id = %2$I))', c.child, c.fk, c.parent);
    execute format('create policy schreiben on public.%1$I for all to authenticated using (exists (select 1 from public.%3$I p where p.id = %2$I)) with check (exists (select 1 from public.%3$I p where p.id = %2$I))', c.child, c.fk, c.parent);
  end loop;
end $$;

-- Strengere Regeln für persönliche Beiträge in gemeinsamen Datensätzen
create policy nur_eigene_insert on public.habit_logs as restrictive for insert to authenticated with check (user_id = (select auth.uid()));
create policy nur_eigene_update on public.habit_logs as restrictive for update to authenticated using (user_id = (select auth.uid()));
create policy nur_eigene_delete on public.habit_logs as restrictive for delete to authenticated using (user_id = (select auth.uid()));
create policy nur_eigene_insert on public.task_comments as restrictive for insert to authenticated with check (author_id = (select auth.uid()));
create policy nur_eigene_update on public.task_comments as restrictive for update to authenticated using (author_id = (select auth.uid()));
create policy nur_eigene_delete on public.task_comments as restrictive for delete to authenticated using (author_id = (select auth.uid()));
-- Medien in Alben: auch das Medium selbst muss sichtbar sein
create policy medium_sichtbar on public.album_media as restrictive for all to authenticated using (exists (select 1 from public.media_items m where m.id = media_id));
-- Verbindungen verwaltet nur der Server; löschen darf die verbindende Person
create policy nur_server on public.integration_connections as restrictive for insert to authenticated with check (false);
create policy nur_server_u on public.integration_connections as restrictive for update to authenticated using (false);
create policy nur_eigene_d on public.integration_connections as restrictive for delete to authenticated using (owner_id = (select auth.uid()));

alter table public.profiles enable row level security;
create policy lesen on public.profiles for select to authenticated using (id = (select auth.uid()) or id in (select user_id from public.household_members where household_id = (select app.my_household())));
create policy aendern on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter table public.households enable row level security;
create policy lesen on public.households for select to authenticated using (id = (select app.my_household()));
create policy aendern on public.households for update to authenticated using (id = (select app.my_household())) with check (id = (select app.my_household()));
alter table public.household_members enable row level security;
create policy lesen on public.household_members for select to authenticated using (household_id = (select app.my_household()));
alter table public.household_invitations enable row level security; -- nur Server: enthält Token-Hashes

do $$ declare t text; begin
  foreach t in array array['user_preferences','dashboard_widgets','push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy eigene on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
  foreach t in array array['ai_usage','automation_jobs','automation_runs','audit_logs','product_stats'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy lesen on public.%I for select to authenticated using (household_id = (select app.my_household()))', t);
  end loop;
  foreach t in array array['integration_secrets','notification_deliveries','rate_limits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
create policy aendern on public.automation_jobs for update to authenticated using (household_id = (select app.my_household())) with check (household_id = (select app.my_household()));
create policy aendern on public.product_stats for update to authenticated using (household_id = (select app.my_household())) with check (household_id = (select app.my_household()));
alter table public.notifications enable row level security;
create policy lesen on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy gelesen on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy loeschen on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.household_invitations from anon, authenticated;
revoke all on all tables in schema public from anon;

-- Abfrage-Indizes
create index on public.tasks (household_id, status, due_date);
create index on public.calendar_events (household_id, start_date);
create index on public.media_items (household_id, taken_at desc);
create index on public.expenses (household_id, spent_on desc);
create index on public.workout_sessions (owner_id, started_at desc);
create index on public.notifications (user_id, created_at desc);
create index on public.notification_deliveries (status, next_attempt_at);
create index on public.reminders (remind_at) where sent_at is null;
create index on public.ai_usage (household_id, created_at);
create index on public.attachments (entity, entity_id);
create index on public.recipes using gin (tags);
