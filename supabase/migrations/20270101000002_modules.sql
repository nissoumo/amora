-- OURA · Fachtabellen. Eigentums-, Sichtbarkeits- und Zeitspalten ergänzt Migration 3 einheitlich.
create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  freq text not null check (freq in ('daily','weekly','monthly','yearly')),
  interval_count int not null default 1 check (interval_count between 1 and 365),
  until date
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  description text, motivation text, notes text,
  category text not null default 'Persönliche Entwicklung',
  period text not null default 'jahr' check (period in ('tag','woche','monat','jahr','leben')),
  target_date date, cover_path text,
  progress int not null default 0 check (progress between 0 and 100),
  completed_at timestamptz
);
create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals on delete cascade,
  title text not null, done_at timestamptz, position double precision not null default 0
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  title text not null, destination text, country_code text check (char_length(country_code) = 2),
  start_date date, end_date date, budget numeric(12,2), notes text, accommodation text,
  status text not null default 'geplant' check (status in ('traum','geplant','besucht')),
  cover_path text,
  check (end_date is null or start_date is null or end_date >= start_date)
);
create table public.trip_activities (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  kind text not null default 'aktivitaet' check (kind in ('aktivitaet','flug','unterkunft','transport')),
  title text not null, day date, time time, location text, notes text, booking_ref text, cost numeric(12,2)
);
create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  title text not null, done boolean not null default false,
  assignee_id uuid references public.profiles on delete set null, position double precision not null default 0
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  description text, category text not null default 'Persönliches',
  priority smallint not null default 1 check (priority between 0 and 3),
  status text not null default 'offen' check (status in ('offen','in_arbeit','erledigt')),
  due_date date, due_time time, remind_minutes int check (remind_minutes between 0 and 43200),
  assignee_id uuid references public.profiles on delete set null, -- null = beide
  position double precision not null default 0,
  completed_at timestamptz, completed_by uuid references public.profiles on delete set null,
  archived_at timestamptz,
  recurring_rule_id uuid references public.recurring_rules on delete set null,
  next_task_id uuid references public.tasks on delete set null,
  goal_id uuid references public.goals on delete set null
);
create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  title text not null, done boolean not null default false, position double precision not null default 0
);
create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 4000)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, remind_at timestamptz not null, sent_at timestamptz
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  kind text not null default 'termin' check (kind in ('termin','geburtstag','jahrestag','meilenstein','feiertag','meal_prep')),
  -- Ortszeit Europe/Berlin; Umrechnung in UTC erst beim Erinnern (sommerzeitsicher)
  start_date date not null, start_time time, end_date date, end_time time,
  location text, notes text, remind_minutes int check (remind_minutes between 0 and 43200),
  assignee_id uuid references public.profiles on delete set null,
  recurring_rule_id uuid references public.recurring_rules on delete set null,
  countdown boolean not null default false,
  external_source text, external_id text,
  check (end_date is null or end_date >= start_date)
);
create unique index calendar_events_external on public.calendar_events (external_source, external_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('task','event','trip')),
  entity_id uuid not null, name text not null, path text not null unique,
  mime text not null, size bigint not null check (size between 1 and 15728640)
);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  week_start date not null check (extract(isodow from week_start) = 1),
  status text not null default 'entwurf' check (status in ('entwurf','bestaetigt')),
  source text not null default 'manuell' check (source in ('manuell','ki')),
  prep jsonb, estimated_cost numeric(10,2)
);
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  description text, image_path text,
  prep_min int check (prep_min >= 0), cook_min int check (cook_min >= 0),
  difficulty text not null default 'einfach' check (difficulty in ('einfach','mittel','anspruchsvoll')),
  servings int not null default 2 check (servings between 1 and 50),
  kcal int, protein_g numeric, carbs_g numeric, fat_g numeric,
  tags text[] not null default '{}', allergens text[] not null default '{}',
  favorite boolean not null default false, excluded boolean not null default false,
  source_url text, source_creator text,
  source_type text not null default 'manuell' check (source_type in ('manuell','web','instagram','bild','video','text','ki')),
  fridge_days int check (fridge_days between 0 and 14), freezable boolean, storage_notes text,
  meal_prep_ok boolean not null default false, notes text,
  rating smallint check (rating between 1 and 5), last_cooked_on date
);
create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes on delete cascade,
  name text not null, quantity numeric check (quantity >= 0), unit text, note text,
  uncertain boolean not null default false, position int not null default 0
);
create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes on delete cascade,
  text text not null, timer_min int check (timer_min between 0 and 1440), temperature_c int,
  uncertain boolean not null default false, position int not null default 0
);
create table public.recipe_imports (
  id uuid primary key default gen_random_uuid(),
  kind text not null, source_url text,
  status text not null check (status in ('pruefen','gespeichert','fehlgeschlagen')),
  draft jsonb, error text, recipe_id uuid references public.recipes on delete set null
);
create table public.meal_plan_items (
  id uuid primary key default gen_random_uuid(),
  meal_plan_id uuid not null references public.meal_plans on delete cascade,
  day smallint not null check (day between 0 and 6),
  slot text not null check (slot in ('mittag','abend','snack_herzhaft','snack_suess')),
  title text not null, recipe_id uuid references public.recipes on delete set null,
  servings int not null default 2 check (servings between 1 and 20),
  locked boolean not null default false, to_freeze boolean not null default false,
  storage_hint text, ingredients jsonb not null default '[]', steps jsonb not null default '[]',
  kcal int, protein_g numeric, rating smallint check (rating between 1 and 5),
  unique (meal_plan_id, day, slot)
);

create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null, position double precision not null default 0
);
create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.shopping_lists on delete cascade,
  name text not null check (char_length(name) between 1 and 200), norm_key text not null default '',
  quantity numeric check (quantity >= 0), unit text, note text,
  category text not null default 'Sonstiges', store text, price numeric(10,2) check (price >= 0), image_path text,
  done boolean not null default false, done_at timestamptz, done_by uuid references public.profiles on delete set null,
  added_by uuid default auth.uid() references public.profiles on delete set null,
  meal_plan_id uuid references public.meal_plans on delete cascade,
  cleared_at timestamptz, position double precision not null default 0
);
-- Idempotenz: ein Produkt je Einheit und Wochenplan genau einmal
create unique index shopping_items_plan_once on public.shopping_items (meal_plan_id, norm_key, coalesce(unit,'')) where meal_plan_id is not null;
create table public.product_stats (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  norm_key text not null, name text not null, category text, unit text, price numeric(10,2),
  times_bought int not null default 0, last_bought_at timestamptz, favorite boolean not null default false,
  unique (household_id, norm_key)
);
create table public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  name text not null, norm_key text not null default '',
  quantity numeric not null default 1 check (quantity >= 0), unit text,
  location text not null default 'Vorratsraum', expires_on date, min_stock numeric check (min_stock >= 0),
  barcode text, notes text, photo_path text
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null, category text not null, is_cardio boolean not null default false, notes text
);
create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null, weekdays smallint[] not null default '{}'
);
create table public.workout_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.workout_plans on delete cascade,
  exercise_id uuid not null references public.exercises on delete cascade,
  sets int not null default 3 check (sets between 1 and 20), reps int not null default 10 check (reps between 1 and 500),
  rest_s int not null default 90 check (rest_s between 0 and 900), position int not null default 0
);
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.workout_plans on delete set null,
  name text not null, started_at timestamptz not null default now(), finished_at timestamptz,
  duration_min int check (duration_min >= 0), distance_km numeric check (distance_km >= 0), notes text,
  together boolean not null default false
);
create table public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions on delete cascade,
  exercise_id uuid not null references public.exercises on delete cascade,
  set_no int not null, reps int check (reps >= 0), weight_kg numeric check (weight_kg >= 0), done boolean not null default true
);
create table public.fitness_measurements (
  id uuid primary key default gen_random_uuid(),
  measured_on date not null default current_date, weight_kg numeric, body_fat numeric,
  waist_cm numeric, chest_cm numeric, hip_cm numeric, photo_path text
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  name text not null, weekly_target int not null default 7 check (weekly_target between 1 and 7),
  remind_time time, archived_at timestamptz
);
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  day date not null, unique (habit_id, user_id, day)
);

create table public.wish_collections (id uuid primary key default gen_random_uuid(), name text not null);
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, image_path text, category text not null default 'Erlebnisse',
  price numeric(12,2) check (price >= 0), saved numeric(12,2) not null default 0 check (saved >= 0),
  url text check (url is null or url ~* '^https?://'), priority smallint not null default 1 check (priority between 0 and 3), desired_on date,
  status text not null default 'inspiration' check (status in ('inspiration','geplant','vorbereitung','erfuellt')),
  collection_id uuid references public.wish_collections on delete set null, position double precision not null default 0
);

create table public.media_items (
  id uuid primary key default gen_random_uuid(),
  drive_id text not null, item_id text not null, name text not null,
  kind text not null check (kind in ('foto','video')), mime text, size bigint,
  taken_at timestamptz not null, width int, height int,
  caption text, description text, place text, tags text[] not null default '{}',
  favorite boolean not null default false, removed_at timestamptz,
  unique (drive_id, item_id)
);
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null, trip_id uuid references public.trips on delete set null
);
create table public.album_media (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums on delete cascade,
  media_id uuid not null references public.media_items on delete cascade,
  position double precision not null default 0, unique (album_id, media_id)
);
create table public.memory_entries (
  id uuid primary key default gen_random_uuid(),
  month date not null check (extract(day from month) = 1),
  kind text not null check (kind in ('moment','nachricht','ort','erfolg','zusammenfassung')),
  body text not null
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  name text not null, kind text not null default 'monat' check (kind in ('monat','haushalt','hochzeit','reise')),
  category text, amount numeric(12,2) not null check (amount >= 0), trip_id uuid references public.trips on delete cascade
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null, amount numeric(12,2) not null check (amount >= 0),
  category text not null default 'Sonstiges', spent_on date not null default current_date,
  paid_by uuid references public.profiles on delete set null,
  budget_id uuid references public.budgets on delete set null,
  trip_id uuid references public.trips on delete set null,
  repeats text check (repeats in ('monatlich','jaehrlich')),
  repeat_of uuid references public.expenses on delete set null, import_hash text
);
create unique index expenses_repeat_once on public.expenses (repeat_of, spent_on) where repeat_of is not null;
create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  title text not null, target numeric(12,2) not null check (target > 0),
  saved numeric(12,2) not null default 0, target_date date, wish_id uuid references public.wishes on delete set null
);
create table public.savings_deposits (
  id uuid primary key default gen_random_uuid(),
  savings_goal_id uuid not null references public.savings_goals on delete cascade,
  amount numeric(12,2) not null, note text, deposited_on date not null default current_date
);

create table public.hero_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text, media_id uuid references public.media_items on delete cascade,
  focal_x smallint not null default 50 check (focal_x between 0 and 100),
  focal_y smallint not null default 40 check (focal_y between 0 and 100),
  check (num_nonnulls(storage_path, media_id) = 1)
);
create table public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('microsoft','google')),
  account_label text, status text not null default 'verbunden' check (status in ('verbunden','fehler')),
  last_error text, drive_id text, root_item_id text, sync_cursor text, last_sync_at timestamptz
);

create table public.ai_conversations (id uuid primary key default gen_random_uuid(), title text not null default 'Neues Gespräch');
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations on delete cascade,
  role text not null check (role in ('user','assistant')), content text not null, actions jsonb
);

-- Persönliche Tabellen (nur die eigene Person)
create table public.dashboard_widgets (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null, position int not null default 0, size text not null default 'm' check (size in ('s','m','l')),
  hidden boolean not null default false, scope text not null default 'alle' check (scope in ('alle','privat','gemeinsam')),
  primary key (user_id, kind)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  category text not null, title text not null, body text, url text,
  dedupe_key text not null, read_at timestamptz, created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'), p256dh text not null, auth text not null, device text,
  created_at timestamptz not null default now()
);

-- Haushaltsweit lesbar, nur der Server schreibt
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  user_id uuid references public.profiles on delete set null,
  feature text not null, model text not null, input_tokens int not null, output_tokens int not null,
  cost_usd numeric(12,6) not null, created_at timestamptz not null default now()
);
create table public.automation_jobs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  key text not null, enabled boolean not null default true,
  weekday smallint check (weekday between 1 and 7), month_day smallint check (month_day between 1 and 28), at time not null,
  unique (household_id, key)
);
create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  job_key text not null, run_key text not null, status text not null default 'laeuft' check (status in ('laeuft','ok','fehler','uebersprungen')),
  attempts int not null default 1, detail text, started_at timestamptz not null default now(), finished_at timestamptz,
  unique (household_id, job_key, run_key)
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households on delete cascade,
  actor_id uuid references public.profiles on delete set null,
  action text not null, entity text, entity_id uuid, created_at timestamptz not null default now()
);

-- Nur Server (Service-Rolle), keine Policies
create table public.integration_secrets (
  connection_id uuid primary key references public.integration_connections on delete cascade,
  ciphertext text not null, updated_at timestamptz not null default now()
);
create table public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications on delete cascade,
  channel text not null check (channel in ('push','email')),
  status text not null default 'offen' check (status in ('offen','gesendet','fehler','uebersprungen')),
  attempts int not null default 0, next_attempt_at timestamptz not null default now(), last_error text,
  created_at timestamptz not null default now(), unique (notification_id, channel)
);
create table public.rate_limits (
  bucket text not null, window_start timestamptz not null, hits int not null default 0, primary key (bucket, window_start)
);
