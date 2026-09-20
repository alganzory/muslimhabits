-- Two fixes, both about who owns a value the client should not.
--
-- 1. habit_completions could not be erased. `user_id` and `habit_id` are
--    `on delete cascade`, but habit_completions_immutable raises on any DELETE,
--    so removing an auth.users row failed with 23001 the moment that user had
--    one completion — breaking the dashboard's Delete User, the admin API and
--    any account-erasure path. Immutability is meant to stop a client
--    rewriting history, not to make accounts undeletable. A cascade is
--    distinguishable because the parent row is already gone by the time the
--    child trigger fires, inside the same transaction.
--
-- 2. archived_at was written from the browser clock. Every other timestamp
--    here is server-authored precisely because §13 says not to trust the
--    client's clock, and freeze_habit_columns does not cover this one. A fast
--    device clock puts archived_at in the future, and isScheduledOn then
--    treats days the habit was archived as still scheduled, skewing the
--    thirty-day rate after a restore (§7.7, §7.10).

create or replace function public.reject_completion_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Erasure of the owning account or habit, not a rewrite of history.
  if tg_op = 'DELETE'
     and (
       not exists (select 1 from auth.users u where u.id = old.user_id)
       or not exists (select 1 from public.user_habits h where h.id = old.habit_id)
     )
  then
    return old;
  end if;

  raise exception 'habit_completions rows are immutable'
    using errcode = 'restrict_violation';
end;
$$;

-- §7.7: archiving records only the current state. The client says *whether* a
-- habit is archived by sending a non-null archived_at; the server decides
-- *when*, and a habit already archived keeps its original timestamp.
create or replace function public.set_archived_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Habits are always created active.
    new.archived_at := null;
  elsif new.archived_at is null then
    -- Restoring: active again, immediately (§7.7).
    new.archived_at := null;
  elsif old.archived_at is null then
    -- Archiving now. The server's clock decides, never the browser's (§13).
    new.archived_at := now();
  else
    -- Already archived and staying archived: the original stands.
    new.archived_at := old.archived_at;
  end if;

  return new;
end;
$$;

revoke all on function public.set_archived_at() from public, anon, authenticated;

-- Fires after user_habits_freeze_columns and before user_habits_set_updated_at,
-- which is what alphabetical trigger order gives us.
drop trigger if exists user_habits_set_archived_at on public.user_habits;

create trigger user_habits_set_archived_at
  before insert or update on public.user_habits
  for each row execute function public.set_archived_at();
