-- OURA · Kern: Haushalt, Profile, Hilfsfunktionen
create schema if not exists app;
grant usage on schema app to authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 60),
  avatar_path text,
  accent text not null default 'sage' check (accent in ('ocean','rose','sage','champagne')),
  language text not null default 'de',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Unser Zuhause',
  weather_city text, weather_lat numeric, weather_lng numeric,
  weekly_food_budget numeric(10,2) not null default 120 check (weekly_food_budget >= 0),
  ai_monthly_limit_usd numeric(10,2) not null default 10 check (ai_monthly_limit_usd >= 0),
  onedrive_root text not null default 'OURA',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households on delete cascade,
  user_id uuid not null unique references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table public.household_invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  email text not null,
  token_hash text not null unique,
  created_by uuid references public.profiles on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references public.profiles on delete cascade,
  notifications jsonb not null default '{}',
  channels jsonb not null default '{"push":true,"inapp":true,"email":false}',
  quiet_from time default '22:00', quiet_to time default '07:00',
  lead_minutes int not null default 30 check (lead_minutes between 0 and 10080),
  reminder_frequency text not null default 'einmal' check (reminder_frequency in ('einmal','taeglich')),
  diet jsonb not null default '{"flags":["halal","no_pork","no_alcohol"],"allergies":[],"intolerances":[],"preferred":[],"excluded":[],"kcal":null}',
  fitness jsonb not null default '{}',
  theme text not null default 'system' check (theme in ('system','light','dark')),
  ai_photo_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Haushalt der angemeldeten Person. SECURITY DEFINER, damit Policies nicht rekursiv werden.
create function app.my_household() returns uuid
language sql stable security definer set search_path = '' as
$$ select household_id from public.household_members where user_id = (select auth.uid()) $$;
revoke all on function app.my_household() from public;
grant execute on function app.my_household() to authenticated, service_role;

create function app.touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;

-- Eigentum und Sichtbarkeit sind nur durch die Eigentümerin/den Eigentümer änderbar.
create function app.guard_owned() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if; -- Service-Rolle
  if new.household_id is distinct from old.household_id then
    raise exception 'household_id ist unveränderlich' using errcode = '42501';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'owner_id ist unveränderlich' using errcode = '42501';
  end if;
  if new.visibility is distinct from old.visibility and old.owner_id <> (select auth.uid()) then
    raise exception 'Nur die Eigentümerin oder der Eigentümer darf die Sichtbarkeit ändern' using errcode = '42501';
  end if;
  return new;
end $$;

-- Ein Haushalt hat genau zwei Plätze.
create function app.max_two_members() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.households where id = new.household_id for update;
  if (select count(*) from public.household_members where household_id = new.household_id) >= 2 then
    raise exception 'Der Haushalt ist bereits vollständig' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger max_two before insert on public.household_members for each row execute function app.max_two_members();

create trigger touch before update on public.profiles for each row execute function app.touch();
create trigger touch before update on public.households for each row execute function app.touch();
create trigger touch before update on public.user_preferences for each row execute function app.touch();
