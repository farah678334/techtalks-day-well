-- 02_rls_policies.sql
-- Turns on Row Level Security (RLS) and sets who can do what.
-- Run this second, after 01_tables.sql.
--
-- Rules:
--   * Logged-out visitors (anon) can do nothing with these tables.
--   * Logged-in users (authenticated) can only see and change their OWN rows.
--   * conditions and symptoms are shared lists: logged-in users can read them
--     but not change them.
--   * Tables without a user_id (task_completions, tracker_logs, symptom_logs)
--     check ownership through their parent row.

-- ---------------------------------------------------------------
-- Table permissions (grants)
-- ---------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

-- shared lists: read only
grant select on public.conditions to authenticated;
grant select on public.symptoms   to authenticated;

-- profiles: no delete (a profile is removed only with the account)
grant select, insert, update on public.profiles to authenticated;

-- everything else: full access, narrowed by the policies below
grant select, insert, update, delete on
  public.custom_conditions,
  public.daily_checkins,
  public.goals,
  public.habit_logs,
  public.instructions,
  public.symptom_logs,
  public.task_completions,
  public.tracker_logs,
  public.user_conditions
to authenticated;

-- ---------------------------------------------------------------
-- Turn on RLS
-- ---------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.conditions        enable row level security;
alter table public.symptoms          enable row level security;
alter table public.user_conditions   enable row level security;
alter table public.custom_conditions enable row level security;
alter table public.instructions      enable row level security;
alter table public.task_completions  enable row level security;
alter table public.tracker_logs      enable row level security;
alter table public.habit_logs        enable row level security;
alter table public.daily_checkins    enable row level security;
alter table public.symptom_logs      enable row level security;
alter table public.goals             enable row level security;

-- ---------------------------------------------------------------
-- Shared lists (read only)
-- ---------------------------------------------------------------
create policy conditions_read on public.conditions
  for select to authenticated using (true);

create policy symptoms_read on public.symptoms
  for select to authenticated using (true);

-- ---------------------------------------------------------------
-- profiles (own row only)
-- ---------------------------------------------------------------
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------
-- Tables with a user_id (own rows only)
-- ---------------------------------------------------------------
create policy user_conditions_own on public.user_conditions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy custom_conditions_own on public.custom_conditions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy instructions_own on public.instructions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy habit_logs_own on public.habit_logs
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy daily_checkins_own on public.daily_checkins
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy goals_own on public.goals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------
-- Tables owned through a parent row
-- ---------------------------------------------------------------
create policy task_completions_own on public.task_completions
  for all to authenticated
  using (exists (
    select 1 from public.instructions i
    where i.id = task_completions.instruction_id
      and i.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.instructions i
    where i.id = task_completions.instruction_id
      and i.user_id = (select auth.uid())));

create policy tracker_logs_own on public.tracker_logs
  for all to authenticated
  using (exists (
    select 1 from public.instructions i
    where i.id = tracker_logs.instruction_id
      and i.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.instructions i
    where i.id = tracker_logs.instruction_id
      and i.user_id = (select auth.uid())));

create policy symptom_logs_own on public.symptom_logs
  for all to authenticated
  using (exists (
    select 1 from public.daily_checkins c
    where c.id = symptom_logs.checkin_id
      and c.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.daily_checkins c
    where c.id = symptom_logs.checkin_id
      and c.user_id = (select auth.uid())));
