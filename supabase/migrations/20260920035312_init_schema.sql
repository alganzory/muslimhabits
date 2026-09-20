-- MuslimHabits v1 schema.
-- Implements SPECS.md §10 (data model), §11 (access rules and RLS) and
-- §7.4 (complete_habit). Three tables only: profiles, user_habits,
-- habit_completions. Presets are a TypeScript constant (§10.2) and
-- push_subscriptions / notification_deliveries are v2 (§10).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- §10.1 requires timezone to be validated against pg_timezone_names. A check
-- constraint cannot contain a subquery, so the lookup is wrapped in a function.
-- pg_timezone_names only changes with the server's tzdata, so treating it as
-- immutable is safe here; the constraint is never used to build an index.
create or replace function public.is_valid_timezone(tz text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select exists (
    select 1 from pg_catalog.pg_timezone_names n where n.name = tz
  );
$$;

comment on function public.is_valid_timezone(text) is
  'True when tz is an IANA identifier known to this server (SPECS.md §10.1).';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (§10.1)
-- ---------------------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'en',
  timezone text not null default 'UTC',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_locale_check check (locale in ('en', 'ar')),
  constraint profiles_timezone_check check (public.is_valid_timezone(timezone))
);

comment on table public.profiles is
  'One row per auth user, created by a trigger on auth.users (SPECS.md §7.1).';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- §7.1: the profile row is inserted by a trigger, never by the client, so it
-- always exists before the first authenticated request. timezone stays 'UTC'
-- until onboarding overwrites it.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- user_habits (§10.3)
-- ---------------------------------------------------------------------------

create table public.user_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  preset_slug text,
  title text not null,
  days_of_week smallint[] not null,
  reminder_time time,
  start_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint user_habits_title_check
    check (char_length(btrim(title)) between 1 and 80),
  constraint user_habits_days_of_week_length_check
    check (array_length(days_of_week, 1) between 1 and 7),
  constraint user_habits_days_of_week_range_check
    check (days_of_week <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[])
);

comment on column public.user_habits.preset_slug is
  'Provenance only; never affects rendering (SPECS.md §10.3).';
comment on column public.user_habits.start_date is
  'Written once from the profile timezone and never recomputed (SPECS.md §10.3).';

-- Today and the habits list both read by owner; archived rows are excluded
-- from the active set rather than deleted (§7.7).
create index user_habits_user_id_active_idx
  on public.user_habits (user_id)
  where archived_at is null;

create index user_habits_user_id_idx on public.user_habits (user_id);

-- §10.3: start_date is (now() at time zone <profile timezone>)::date, set by
-- the database so a client clock cannot anchor a habit to the wrong day.
create or replace function public.set_habit_start_date()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_timezone text;
begin
  select p.timezone into v_timezone
  from public.profiles p
  where p.user_id = new.user_id;

  new.start_date := (now() at time zone coalesce(v_timezone, 'UTC'))::date;
  return new;
end;
$$;

create trigger user_habits_set_start_date
  before insert on public.user_habits
  for each row execute function public.set_habit_start_date();

-- start_date "never changes" (§10.3); user_id is equally fixed so a habit
-- cannot be handed to another account.
create or replace function public.freeze_habit_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.start_date := old.start_date;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger user_habits_freeze_columns
  before update on public.user_habits
  for each row execute function public.freeze_habit_columns();

create trigger user_habits_set_updated_at
  before update on public.user_habits
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- habit_completions (§10.4)
-- ---------------------------------------------------------------------------

create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.user_habits (id) on delete cascade,
  occurrence_date date not null,
  completed_at timestamptz not null default now(),
  timezone_at_completion text not null,
  constraint habit_completions_habit_date_key unique (habit_id, occurrence_date)
);

comment on table public.habit_completions is
  'Immutable completion records; written only by complete_habit (SPECS.md §7.4, §11).';
comment on column public.habit_completions.occurrence_date is
  'The user''s local date at completion time, not the server''s UTC date (SPECS.md §10.4).';

-- Streak and thirty-day-rate reads are per habit over a date range (§7.10).
create index habit_completions_habit_id_date_idx
  on public.habit_completions (habit_id, occurrence_date desc);

create index habit_completions_user_id_date_idx
  on public.habit_completions (user_id, occurrence_date desc);

-- §6.5 / §10.4: once created, a completion cannot be updated or deleted. RLS
-- already denies both to clients; this also blocks the security definer path.
create or replace function public.reject_completion_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'habit_completions rows are immutable'
    using errcode = 'restrict_violation';
end;
$$;

create trigger habit_completions_immutable
  before update or delete on public.habit_completions
  for each row execute function public.reject_completion_mutation();

-- ---------------------------------------------------------------------------
-- complete_habit (§7.4)
-- ---------------------------------------------------------------------------

-- The only write path into habit_completions. security definer, because the
-- authenticated role holds no insert privilege on the table at all.
create or replace function public.complete_habit(habit_id uuid)
returns public.habit_completions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_habit public.user_habits;
  v_timezone text;
  v_today date;
  v_weekday smallint;
  v_completion public.habit_completions;
begin
  -- 1. Read the authenticated user ID.
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = 'insufficient_privilege';
  end if;

  select h.* into v_habit
  from public.user_habits h
  where h.id = complete_habit.habit_id;

  if not found then
    raise exception 'Habit not found' using errcode = 'no_data_found';
  end if;

  -- 2. Verify that the habit belongs to that user.
  if v_habit.user_id <> v_user_id then
    raise exception 'Habit does not belong to user'
      using errcode = 'insufficient_privilege';
  end if;

  -- 3. Verify that the habit is not archived.
  if v_habit.archived_at is not null then
    raise exception 'Habit is archived' using errcode = 'restrict_violation';
  end if;

  -- 4. Load the user's timezone from the profile.
  select p.timezone into v_timezone
  from public.profiles p
  where p.user_id = v_user_id;

  v_timezone := coalesce(v_timezone, 'UTC');

  -- 5. Calculate the user's current local date and weekday. This, not the
  --    browser clock, is the authority on what "today" means (§7.4, §14).
  v_today := (now() at time zone v_timezone)::date;
  v_weekday := extract(dow from v_today)::smallint;

  -- 6. Verify that the habit is scheduled today.
  if not (v_weekday = any (v_habit.days_of_week)) then
    raise exception 'Habit is not scheduled today'
      using errcode = 'restrict_violation';
  end if;

  -- 7. Verify that today is on or after the habit's start date.
  if v_today < v_habit.start_date then
    raise exception 'Date precedes the habit start date'
      using errcode = 'restrict_violation';
  end if;

  -- 8. Insert if one does not already exist. Idempotence comes from the unique
  --    constraint, not a prior read, so concurrent calls produce one row (§14).
  insert into public.habit_completions (
    user_id, habit_id, occurrence_date, timezone_at_completion
  )
  values (v_user_id, v_habit.id, v_today, v_timezone)
  on conflict (habit_id, occurrence_date) do nothing
  returning * into v_completion;

  if v_completion.id is null then
    select c.* into v_completion
    from public.habit_completions c
    where c.habit_id = v_habit.id
      and c.occurrence_date = v_today;
  end if;

  -- 9. Return the resulting completion. "Already exists" is a success (§7.4).
  return v_completion;
end;
$$;

comment on function public.complete_habit(uuid) is
  'Sole insert path into habit_completions; idempotent per (habit, local date) (SPECS.md §7.4).';

-- ---------------------------------------------------------------------------
-- Row Level Security (§11)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.user_habits enable row level security;
alter table public.habit_completions enable row level security;

-- Profiles: read and update own only. Inserts come from the auth trigger and
-- deletes cascade from auth.users, so neither gets a policy.
create policy "profiles: select own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Habits: read, create, update own. Archiving and restoring are updates of
-- archived_at. Hard deletion has no policy, so it is denied (§11).
create policy "user_habits: select own"
  on public.user_habits for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_habits: insert own"
  on public.user_habits for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_habits: update own"
  on public.user_habits for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Completions: read own only. No insert, update or delete policy exists, so
-- every direct client write is denied; complete_habit is the only way in.
create policy "habit_completions: select own"
  on public.habit_completions for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

-- Belt and braces alongside RLS: the roles simply do not hold the privileges
-- the spec denies.
revoke all on public.profiles from anon, authenticated;
revoke all on public.user_habits from anon, authenticated;
revoke all on public.habit_completions from anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.user_habits to authenticated;
grant select on public.habit_completions to authenticated;

revoke all on function public.complete_habit(uuid) from public, anon;
grant execute on function public.complete_habit(uuid) to authenticated;

-- Trigger functions live in public, so PostgREST would otherwise expose them at
-- /rest/v1/rpc/<name>. Triggers check EXECUTE at creation time, not per fire,
-- so revoking here leaves them working. complete_habit is the deliberate
-- exception: it is the client's only write path into habit_completions.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.set_habit_start_date() from public, anon, authenticated;
revoke all on function public.freeze_habit_columns() from public, anon, authenticated;
revoke all on function public.reject_completion_mutation() from public, anon, authenticated;
