-- 07_health_records.sql
-- Medications, allergies and vaccinations for the My health page.
-- Run this in the Supabase SQL Editor, after 01_tables.sql and 02_rls_policies.sql.
-- The grants are in this file because 02_rls_policies.sql only covers the
-- tables that existed when it was written.

-- ---------------------------------------------------------------
-- health_records: one row per medication, allergy or vaccination.
-- Deleting the account deletes its records (on delete cascade).
-- ---------------------------------------------------------------
create table public.health_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  type        text not null,
  name        text not null,
  note        text,
  created_at  timestamptz not null default now(),
  constraint check_health_record_type
    check (type in ('medication', 'allergy', 'vaccination'))
);

alter table public.health_records enable row level security;

-- no access for logged-out visitors, full access for logged-in users
-- (narrowed to their own rows by the policy below)
revoke all on public.health_records from anon, authenticated;
grant select, insert, update, delete on public.health_records to authenticated;

-- a user can select, insert, update and delete only their own records
create policy health_records_own on public.health_records
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
