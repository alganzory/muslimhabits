-- complete_habit could never insert: `on conflict (habit_id, occurrence_date)`
-- is ambiguous between the function's `habit_id` parameter and the column of
-- the same name on habit_completions, so every call raised 42702 and PostgREST
-- returned 400. The rest of the function disambiguates by qualifying the
-- parameter (`complete_habit.habit_id`); the conflict target cannot be
-- qualified that way, so it names the constraint instead — which also says out
-- loud which uniqueness rule is providing the idempotence §7.4 requires.
--
-- Only that one line differs from 20260920035312_init_schema.sql.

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
  on conflict on constraint habit_completions_habit_date_key do nothing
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
