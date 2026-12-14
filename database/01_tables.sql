-- 01_tables.sql
-- Creates the 12 Day Well tables in their final form.
-- Run this first, in the Supabase SQL Editor.
-- (gen_random_uuid() is built into Supabase Postgres.)

-- ---------------------------------------------------------------
-- profiles: one row per user. The id is the same as the login id
-- (auth.users). Rows are created automatically by the trigger in
-- 03_profile_trigger.sql, never by the frontend.
-- ---------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id),
  first_name  text not null,
  last_name   text not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- conditions: the shared list of health conditions (read-only in the app)
-- ---------------------------------------------------------------
create table public.conditions (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text
);

-- ---------------------------------------------------------------
-- symptoms: the shared list of symptoms (read-only in the app)
-- ---------------------------------------------------------------
create table public.symptoms (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique
);

-- ---------------------------------------------------------------
-- user_conditions: which conditions a user picked
-- ---------------------------------------------------------------
create table public.user_conditions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id),
  condition_id  uuid not null references public.conditions (id),
  constraint unique_user_condition unique (user_id, condition_id)
);

-- ---------------------------------------------------------------
-- custom_conditions: conditions a user typed themselves (private)
-- ---------------------------------------------------------------
create table public.custom_conditions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id),
  condition_name  text not null,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- instructions: the routines a user adds
-- is_essential is used by Light Day Mode (low energy = essential only)
-- category is one of Nutrition, Movement, Rest or Personal
-- ---------------------------------------------------------------
create table public.instructions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id),
  title              text not null,
  description        text,
  instructions_type  text not null,
  scheduled_time     time,
  daily_target       numeric,
  target_unit        text,
  created_at         timestamptz not null default now(),
  is_essential       boolean not null default false,
  category           text not null default 'Personal',
  constraint check_instruction_type
    check (instructions_type = any (array['schedule', 'tracker'])),
  constraint check_daily_target
    check (daily_target is null or daily_target > 0),
  constraint instructions_category_check
    check (category in ('Nutrition', 'Movement', 'Rest', 'Personal'))
);

-- ---------------------------------------------------------------
-- task_completions: Done or Skipped for a scheduled instruction on a day
-- Deleting an instruction deletes its completions (on delete cascade).
-- ---------------------------------------------------------------
create table public.task_completions (
  id              uuid primary key default gen_random_uuid(),
  instruction_id  uuid not null
                  references public.instructions (id) on delete cascade,
  task_date       date not null,
  status          text not null,
  completed_at    timestamptz,
  constraint check_task_status
    check (status = any (array['Done', 'Skipped'])),
  constraint unique_task_completion unique (instruction_id, task_date)
);

-- ---------------------------------------------------------------
-- tracker_logs: amounts recorded for tracker instructions
-- Deleting an instruction deletes its logs (on delete cascade).
-- ---------------------------------------------------------------
create table public.tracker_logs (
  id               uuid primary key default gen_random_uuid(),
  instruction_id   uuid not null
                   references public.instructions (id) on delete cascade,
  log_date         date not null,
  recorded_amount  numeric not null,
  created_at       timestamptz not null default now(),
  constraint check_recorded_amount check (recorded_amount >= 0)
);

-- ---------------------------------------------------------------
-- habit_logs: one log per habit per day
-- ---------------------------------------------------------------
create table public.habit_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id),
  habit_name    text not null,
  habit_date    date not null,
  is_completed  boolean not null default false,
  created_at    timestamptz not null default now(),
  constraint unique_user_habit_per_day
    unique (user_id, habit_name, habit_date)
);

-- ---------------------------------------------------------------
-- daily_checkins: one check-in per user per day
-- energy_level: 1 = Low, 2 = Okay, 3 = Good (there is no mood column)
-- ---------------------------------------------------------------
create table public.daily_checkins (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null,
  checkin_date  date not null,
  energy_level  integer,
  notes         text,
  created_at    timestamptz not null default now(),
  constraint daily_checkins_uder_id_fkey
    foreign key (user_id) references public.profiles (id),
  constraint daily_checkins_energy_level_check
    check (energy_level >= 1 and energy_level <= 3),
  constraint unique_user_daily_checkin unique (user_id, checkin_date)
);

-- ---------------------------------------------------------------
-- symptom_logs: a symptom added to a check-in (no user_id: ownership
-- comes from the check-in). Deleting a check-in deletes its logs.
-- ---------------------------------------------------------------
create table public.symptom_logs (
  id          uuid primary key default gen_random_uuid(),
  checkin_id  uuid not null
              references public.daily_checkins (id) on delete cascade,
  symptom_id  uuid not null references public.symptoms (id),
  constraint unique_checkin_symptom unique (checkin_id, symptom_id)
);

-- ---------------------------------------------------------------
-- goals: a user's own goals (Add a Goal page)
-- status is Active or Done. Deleting the account deletes its goals.
-- ---------------------------------------------------------------
create table public.goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  target      text,
  end_date    date,
  status      text not null default 'Active',
  created_at  timestamptz not null default now(),
  constraint check_goal_status
    check (status = any (array['Active', 'Done']))
);
