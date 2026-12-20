-- 10_measurements.sql
-- Numbers that change over time (weight, blood sugar, heart rate) for the Measurements page.
-- Run this in the Supabase SQL Editor, after 01_tables.sql and 02_rls_policies.sql.
-- The grants are in this file because 02_rls_policies.sql only covers the
-- tables that existed when it was written.

-- ---------------------------------------------------------------
-- measurements: one row per recorded number.
-- Deleting the account deletes its measurements (on delete cascade).
-- ---------------------------------------------------------------
create table public.measurements (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  type         text not null,
  value        numeric not null,
  unit         text not null,
  measured_on  date not null,
  note         text,
  created_at   timestamptz not null default now(),
    constraint check_measurement_type
    check (type in ('weight', 'blood_sugar', 'heart_rate', 'height')),
  constraint check_measurement_value check (value > 0)
);

alter table public.measurements enable row level security;

-- no access for logged-out visitors, full access for logged-in users
-- (narrowed to their own rows by the policy below)
revoke all on public.measurements from anon, authenticated;
grant select, insert, update, delete on public.measurements to authenticated;

-- a user can select, insert, update and delete only their own measurements
create policy measurements_own on public.measurements
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
