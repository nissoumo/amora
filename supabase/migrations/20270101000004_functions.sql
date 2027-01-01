-- OURA · Geschäftslogik in der Datenbank
create function app.norm_key(t text) returns text language sql immutable set search_path = '' as
$$ select btrim(regexp_replace(lower(t), '\s+', ' ', 'g')) $$;

create function app.set_norm_key() returns trigger language plpgsql set search_path = '' as
$$ begin if coalesce(new.norm_key,'') = '' or (tg_op = 'UPDATE' and new.name is distinct from old.name and new.norm_key = old.norm_key)
  then new.norm_key := app.norm_key(new.name); end if; return new; end $$;
create trigger norm_key before insert or update on public.shopping_items for each row execute function app.set_norm_key();
create trigger norm_key before insert or update on public.pantry_items for each row execute function app.set_norm_key();

create function app.next_date(d date, f text, n int) returns date language sql immutable set search_path = '' as
$$ select (d + case f when 'daily' then make_interval(days => n) when 'weekly' then make_interval(weeks => n)
  when 'monthly' then make_interval(months => n) else make_interval(years => n) end)::date $$;

-- Erledigen: Zeitstempel setzen, Folgetermin anlegen; Rückgängig: unberührten Folgetermin wieder entfernen
create function app.task_status() returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.recurring_rules; d date; nid uuid;
begin
  if new.visibility = 'private' then new.assignee_id := new.owner_id; end if;
  if tg_op = 'UPDATE' and new.status = 'erledigt' and old.status <> 'erledigt' then
    new.completed_at := now(); new.completed_by := coalesce((select auth.uid()), new.completed_by);
    if new.recurring_rule_id is not null and new.due_date is not null and new.next_task_id is null then
      select * into r from public.recurring_rules where id = new.recurring_rule_id;
      d := app.next_date(new.due_date, r.freq, r.interval_count);
      while d <= (now() at time zone 'Europe/Berlin')::date loop d := app.next_date(d, r.freq, r.interval_count); end loop;
      if r.until is null or d <= r.until then
        insert into public.tasks (household_id, owner_id, visibility, title, description, category, priority, due_date, due_time,
          remind_minutes, assignee_id, recurring_rule_id, goal_id, position)
        values (new.household_id, new.owner_id, new.visibility, new.title, new.description, new.category, new.priority, d, new.due_time,
          new.remind_minutes, new.assignee_id, new.recurring_rule_id, new.goal_id, new.position) returning id into nid;
        insert into public.subtasks (task_id, title, position) select nid, title, position from public.subtasks where task_id = new.id;
        new.next_task_id := nid;
      end if;
    end if;
  elsif tg_op = 'UPDATE' and new.status <> 'erledigt' and old.status = 'erledigt' then
    new.completed_at := null; new.completed_by := null; new.next_task_id := null;
  end if;
  return new;
end $$;
create trigger status before insert or update on public.tasks for each row execute function app.task_status();

-- Erst nach dem Update löschen: im BEFORE-Trigger würde der Fremdschlüssel dieselbe Zeile erneut ändern
create function app.task_undo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'erledigt' and new.status <> 'erledigt' and old.next_task_id is not null then
    delete from public.tasks where id = old.next_task_id and status = 'offen';
  end if; return null;
end $$;
create trigger undo after update on public.tasks for each row execute function app.task_undo();

create function app.goal_progress() returns trigger language plpgsql security definer set search_path = '' as $$
declare g uuid := coalesce(new.goal_id, old.goal_id); total int; fertig int;
begin
  select count(*), count(done_at) into total, fertig from public.goal_milestones where goal_id = g;
  if total > 0 then
    update public.goals set progress = round(100.0 * fertig / total),
      completed_at = case when fertig = total then coalesce(completed_at, now()) else null end where id = g;
  end if; return null;
end $$;
create trigger progress after insert or update or delete on public.goal_milestones for each row execute function app.goal_progress();

create function app.savings_sum() returns trigger language plpgsql security definer set search_path = '' as $$
declare g uuid := coalesce(new.savings_goal_id, old.savings_goal_id); s numeric;
begin
  select coalesce(sum(amount),0) into s from public.savings_deposits where savings_goal_id = g;
  update public.savings_goals set saved = s where id = g;
  update public.wishes set saved = greatest(s,0) where id = (select wish_id from public.savings_goals where id = g);
  return null;
end $$;
create trigger summe after insert or update or delete on public.savings_deposits for each row execute function app.savings_sum();

-- Einkauf: wer/wann, Häufigkeit. Private Listen fließen nicht in die gemeinsame Statistik ein.
create function app.shopping_done() returns trigger language plpgsql security definer set search_path = '' as $$
declare l public.shopping_lists;
begin
  if new.done and not old.done then
    new.done_at := now(); new.done_by := coalesce((select auth.uid()), new.done_by);
    select * into l from public.shopping_lists where id = new.list_id;
    if l.visibility = 'shared' then
      insert into public.product_stats (household_id, norm_key, name, category, unit, price, times_bought, last_bought_at)
      values (l.household_id, new.norm_key, new.name, new.category, new.unit, new.price, 1, now())
      on conflict (household_id, norm_key) do update set times_bought = public.product_stats.times_bought + 1, last_bought_at = now(),
        category = excluded.category, unit = coalesce(excluded.unit, public.product_stats.unit), price = coalesce(excluded.price, public.product_stats.price);
    end if;
  elsif old.done and not new.done then
    new.done_at := null; new.done_by := null;
    update public.product_stats p set times_bought = greatest(times_bought - 1, 0) from public.shopping_lists l2
      where l2.id = new.list_id and l2.visibility = 'shared' and p.household_id = l2.household_id and p.norm_key = new.norm_key;
  end if; return new;
end $$;
create trigger erledigt before update on public.shopping_items for each row execute function app.shopping_done();

-- Mitteilung an die andere Person; private Datensätze lösen nie eine aus
create function app.notify_partner(h uuid, actor uuid, cat text, ttl text, bdy text, link text, dk text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, category, title, body, url, dedupe_key)
  select m.user_id, cat, ttl, bdy, link, dk from public.household_members m where m.household_id = h and m.user_id <> actor
  on conflict (user_id, dedupe_key) do nothing $$;
create function app.task_notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid());
begin
  if actor is not null and new.visibility = 'shared' and new.assignee_id is not null and new.assignee_id <> actor
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    perform app.notify_partner(new.household_id, actor, 'aufgabe_zugewiesen', 'Neue Aufgabe für dich', new.title, '/aufgaben?id=' || new.id, 'zugewiesen:' || new.id || ':' || new.assignee_id);
  end if; return null;
end $$;
create trigger mitteilung after insert or update on public.tasks for each row execute function app.task_notify();
create function app.shopping_notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare l public.shopping_lists; actor uuid := (select auth.uid());
begin
  select * into l from public.shopping_lists where id = new.list_id;
  if actor is not null and l.visibility = 'shared' and new.meal_plan_id is null then
    perform app.notify_partner(l.household_id, actor, 'einkauf', l.name || ' aktualisiert', new.name || ' wurde hinzugefügt', '/einkauf', 'einkauf:' || l.id || ':' || to_char(now(), 'YYYYMMDDHH24'));
  end if; return null;
end $$;
create trigger mitteilung after insert on public.shopping_items for each row execute function app.shopping_notify();
create function app.queue_delivery() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.notification_deliveries (notification_id, channel) values (new.id, 'push'), (new.id, 'email'); return null; end $$;
create trigger zustellung after insert on public.notifications for each row execute function app.queue_delivery();

-- Wochenplan → Einkaufsliste. Mehrfach aufrufbar: ersetzt nur offene Positionen desselben Plans, erledigte bleiben unberührt.
create function public.sync_meal_plan_shopping(p_plan uuid, p_list uuid, p_items jsonb) returns int
language plpgsql security invoker set search_path = '' as $$
declare n int;
begin
  perform 1 from public.meal_plans where id = p_plan for update;
  if not found then raise exception 'Wochenplan nicht gefunden' using errcode = 'P0002'; end if;
  delete from public.shopping_items s where s.meal_plan_id = p_plan and not s.done
    and not exists (select 1 from jsonb_array_elements(p_items) i where i->>'norm_key' = s.norm_key and coalesce(i->>'unit','') = coalesce(s.unit,''));
  insert into public.shopping_items (list_id, meal_plan_id, name, norm_key, quantity, unit, category, note)
  select p_list, p_plan, i->>'name', i->>'norm_key', (i->>'quantity')::numeric, nullif(i->>'unit',''), coalesce(i->>'category','Sonstiges'), i->>'note'
  from jsonb_array_elements(p_items) i
  on conflict (meal_plan_id, norm_key, (coalesce(unit,''))) where meal_plan_id is not null
  do update set quantity = excluded.quantity, category = excluded.category, note = excluded.note where not public.shopping_items.done;
  select count(*) into n from public.shopping_items where meal_plan_id = p_plan; return n;
end $$;

-- Einkauf abschließen: Erledigtes in den Vorrat übernehmen und von der Liste nehmen
create function public.finish_shopping(p_list uuid, p_to_pantry boolean) returns int
language plpgsql security invoker set search_path = '' as $$
declare it record; pid uuid; n int := 0;
begin
  for it in update public.shopping_items set cleared_at = now() where list_id = p_list and done and cleared_at is null returning * loop
    n := n + 1;
    if p_to_pantry then
      select id into pid from public.pantry_items where norm_key = it.norm_key and coalesce(unit,'') = coalesce(it.unit,'') order by expires_on nulls last limit 1;
      if pid is not null then update public.pantry_items set quantity = quantity + coalesce(it.quantity,1) where id = pid;
      else insert into public.pantry_items (name, norm_key, quantity, unit, location) values (it.name, it.norm_key, coalesce(it.quantity,1), it.unit,
        case it.category when 'Tiefkühlprodukte' then 'Gefrierschrank' when 'Milchprodukte' then 'Kühlschrank' when 'Fleisch und Fisch' then 'Kühlschrank'
          when 'Obst und Gemüse' then 'Kühlschrank' when 'Drogerie' then 'Badezimmer' when 'Haushaltsartikel' then 'Haushaltsbedarf' else 'Vorratsraum' end);
      end if;
    end if;
  end loop; return n;
end $$;

-- Haushalt anlegen (nur Server)
create function public.create_household(p_user uuid, p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  lock table public.households in exclusive mode;
  if exists (select 1 from public.households) then raise exception 'Haushalt existiert bereits' using errcode = '23505'; end if;
  insert into public.households (name) values (p_name) returning id into h;
  insert into public.household_members (household_id, user_id, role) values (h, p_user, 'owner');
  insert into public.shopping_lists (household_id, owner_id, name, position)
    select h, p_user, n, o from unnest(array['Wocheneinkauf','Haushalt','Drogerie','Geschenke','Sonstiges']) with ordinality u(n,o);
  insert into public.automation_jobs (household_id, key, weekday, month_day, at) values
    (h,'mealplan',5,null,'08:00'),(h,'einkauf',6,null,'09:00'),(h,'mealprep',7,null,'10:00'),(h,'wochenrueckblick',7,null,'19:00'),(h,'monatsrueckblick',null,1,'09:00');
  insert into public.exercises (household_id, owner_id, name, category, is_cardio) select h, p_user, e.n, e.c, e.k from (values
    ('Bankdrücken','Brust',false),('Schrägbankdrücken','Brust',false),('Liegestütze','Brust',false),('Butterfly','Brust',false),
    ('Klimmzüge','Rücken',false),('Latzug','Rücken',false),('Langhantelrudern','Rücken',false),('Kreuzheben','Rücken',false),
    ('Schulterdrücken','Schultern',false),('Seitheben','Schultern',false),('Face Pulls','Schultern',false),
    ('Bizepscurls','Arme',false),('Trizepsdrücken','Arme',false),('Hammercurls','Arme',false),
    ('Kniebeugen','Beine',false),('Beinpresse','Beine',false),('Ausfallschritte','Beine',false),('Hip Thrust','Beine',false),('Wadenheben','Beine',false),
    ('Plank','Bauch',false),('Crunches','Bauch',false),('Beinheben','Bauch',false),
    ('Laufen','Ausdauer',true),('Radfahren','Ausdauer',true),('Rudern (Ergometer)','Ausdauer',true),
    ('Hüftmobilisation','Mobility',false),('Brustwirbelsäule mobilisieren','Mobility',false),('Hamstring-Dehnung','Stretching',false),('Schulterdehnung','Stretching',false)) e(n,c,k);
  return h;
end $$;
revoke all on function public.create_household(uuid,text) from public, anon, authenticated;
grant execute on function public.create_household(uuid,text) to service_role;

-- Konto löschen: Privates verschwindet, Gemeinsames geht an die verbleibende Person über (nur Server)
create function public.release_account(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h uuid; partner uuid; t text;
begin
  select household_id into h from public.household_members where user_id = p_user;
  select user_id into partner from public.household_members where household_id = h and user_id <> p_user;
  if partner is null then delete from public.households where id = h; return; end if;
  for t in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'visibility' loop
    execute format('delete from public.%I where owner_id = $1 and visibility = ''private''', t) using p_user;
    execute format('update public.%I set owner_id = $2 where owner_id = $1', t) using p_user, partner;
  end loop;
  update public.household_members set role = 'owner' where user_id = partner;
end $$;
revoke all on function public.release_account(uuid) from public, anon, authenticated;
grant execute on function public.release_account(uuid) to service_role;

create function public.hit_rate_limit(p_bucket text, p_window_s int, p_max int) returns boolean language plpgsql security definer set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_s) * p_window_s); n int;
begin
  insert into public.rate_limits values (p_bucket, w, 1) on conflict (bucket, window_start) do update set hits = public.rate_limits.hits + 1 returning hits into n;
  delete from public.rate_limits where window_start < now() - interval '2 days';
  return n <= p_max;
end $$;
revoke all on function public.hit_rate_limit(text,int,int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text,int,int) to service_role;

-- Lauf einer Automation genau einmal beanspruchen; fehlgeschlagene Läufe bis zu dreimal wiederholen
create function public.claim_run(p_household uuid, p_job text, p_run text) returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid;
begin
  insert into public.automation_runs (household_id, job_key, run_key) values (p_household, p_job, p_run)
  on conflict (household_id, job_key, run_key) do update set attempts = public.automation_runs.attempts + 1, status = 'laeuft', started_at = now()
    where public.automation_runs.attempts < 3 and (public.automation_runs.status = 'fehler' or (public.automation_runs.status = 'laeuft' and public.automation_runs.started_at < now() - interval '15 minutes'))
  returning id into r; return r;
end $$;
revoke all on function public.claim_run(uuid,text,text) from public, anon, authenticated;
grant execute on function public.claim_run(uuid,text,text) to service_role;

-- Audit: Löschungen und Sichtbarkeitswechsel, ohne Inhalte
create function app.audit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return null; end if;
  if tg_op = 'DELETE' then
    if old.visibility = 'shared' then insert into public.audit_logs (household_id, actor_id, action, entity, entity_id) values (old.household_id, (select auth.uid()), 'geloescht', tg_table_name, old.id); end if;
  elsif new.visibility is distinct from old.visibility then
    insert into public.audit_logs (household_id, actor_id, action, entity, entity_id) values (new.household_id, (select auth.uid()), 'sichtbarkeit', tg_table_name, new.id);
  end if; return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['tasks','calendar_events','goals','trips','recipes','media_items','albums','expenses','savings_goals','wishes','workout_sessions','fitness_measurements'] loop
    execute format('create trigger audit after update or delete on public.%I for each row execute function app.audit()', t);
  end loop;
end $$;

revoke all on function public.sync_meal_plan_shopping(uuid,uuid,jsonb), public.finish_shopping(uuid,boolean) from public, anon;
grant execute on function public.sync_meal_plan_shopping(uuid,uuid,jsonb), public.finish_shopping(uuid,boolean) to authenticated, service_role;
