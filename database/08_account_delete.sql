-- Day Well: account deletion and the account registry (SCRUM-64)
-- Run this AFTER 01 to 06 (and 07 if it exists) on a database that already has the tables.
-- Already applied to the live project on 15 Dec 2026.
--
-- What it does:
-- 1. Makes deleting a user cascade to all of their data.
-- 2. Creates account_registry: one row per account (email and dates only).
--    The row survives deletion and is marked 'deactivated'. Only the admin API
--    reads it, through SQL functions. Nobody can read it from the browser.
-- 3. Fills the registry on sign up, and marks it on delete.
-- 4. Creates delete_my_account(): a logged-in user deletes their own account.

begin;

-- 1. Cascade deletes (the typo in daily_checkins_uder_id_fkey is fixed here)
alter table public.profiles
  drop constraint profiles_id_fkey,
  add constraint profiles_id_fkey
    foreign key (id) references auth.users(id) on delete cascade;

alter table public.user_conditions
  drop constraint user_conditions_user_id_fkey,
  add constraint user_conditions_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.custom_conditions
  drop constraint custom_conditions_user_id_fkey,
  add constraint custom_conditions_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.instructions
  drop constraint instructions_user_id_fkey,
  add constraint instructions_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.daily_checkins
  drop constraint daily_checkins_uder_id_fkey,
  add constraint daily_checkins_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.habit_logs
  drop constraint habit_logs_user_id_fkey,
  add constraint habit_logs_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

-- 2. Account registry (no foreign key on purpose, so the row survives deletion)
create table public.account_registry (
  user_id        uuid primary key,
  email          text,
  created_at     timestamptz not null,
  status         text not null default 'active' check (status in ('active','deactivated')),
  deactivated_at timestamptz,
  deactivated_by text check (deactivated_by in ('user','admin','system'))
);

alter table public.account_registry enable row level security;
revoke all on public.account_registry from anon, authenticated;

-- 3. Fill the registry on sign up, and mark it when an account is deleted
create or replace function public.registry_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.account_registry (user_id, email, created_at)
  values (new.id, new.email, new.created_at)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger registry_on_signup
  after insert on auth.users
  for each row execute function public.registry_on_signup();

create or replace function public.registry_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.account_registry
     set status = 'deactivated', deactivated_at = now(), deactivated_by = 'system'
   where user_id = old.id and status = 'active';
  return old;
end;
$$;

create trigger registry_on_delete
  after delete on auth.users
  for each row execute function public.registry_on_delete();

-- One-time copy of the accounts that already existed
insert into public.account_registry (user_id, email, created_at)
select id, email, created_at from auth.users
on conflict (user_id) do nothing;

commit;

-- 4. A logged-in user deletes their own account (id comes from the login only)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  update public.account_registry
     set status = 'deactivated', deactivated_at = now(), deactivated_by = 'user'
   where user_id = uid;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;