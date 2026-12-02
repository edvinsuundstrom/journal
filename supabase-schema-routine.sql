-- ============================================================================
-- Recovery Journal — Routine schema
--
-- Run once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
--
-- routine_versions keeps EVERY version of your standard routine. Changing the
-- routine adds a new row instead of overwriting the old one, so you have a
-- record of what it was and from which date it applied.
-- ============================================================================

create table if not exists public.routine_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  routine_text text not null,
  effective_date date not null default current_date, -- the routine applies from this date on
  created_at timestamptz not null default now()
);

alter table public.routine_versions enable row level security;

create policy "Select own routines" on public.routine_versions for select using (auth.uid() = user_id);
create policy "Insert own routines" on public.routine_versions for insert with check (auth.uid() = user_id);
create policy "Update own routines" on public.routine_versions for update using (auth.uid() = user_id);
create policy "Delete own routines" on public.routine_versions for delete using (auth.uid() = user_id);

-- Table grants (separate from RLS; without them you get "permission denied").
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.routine_versions to anon, authenticated;

-- ----------------------------------------------------------------------------
-- OPTIONAL cleanup of the old Workouts feature (exercise logging, sets, 1RM).
-- The app no longer uses these tables, but leaving them does no harm.
-- Dropping them PERMANENTLY DELETES any workouts you logged — export your
-- workout CSV first if you want to keep that data. To drop them, remove the
-- leading "-- " from the four lines below and run them.
-- ----------------------------------------------------------------------------
-- drop table if exists public.exercise_sets;
-- drop table if exists public.session_exercises;
-- drop table if exists public.workout_sessions;
-- drop table if exists public.exercises;
