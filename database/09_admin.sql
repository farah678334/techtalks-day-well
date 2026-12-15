-- Day Well: admin role and admin functions (SCRUM-67)
-- Run this AFTER 08_account_delete.sql (it needs account_registry).
-- Already applied to the live project on 15 Dec 2026.
--
-- Only accounts listed in public.admins are admins. Nobody can add or remove
-- rows from the app: add an admin by hand in the Supabase SQL Editor.
-- All admin data goes through the SQL functions below. Each one checks
-- is_admin() first and raises 'forbidden' (42501) for everyone else.

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admins enable row level security;

-- A logged-in user can only read their own row. No insert, update or delete policy.
create policy admins_read_own on public.admins
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.admins from anon;
revoke insert, update, delete on public.admins from authenticated;
grant select on public.admins to authenticated;

-- To add an admin (replace the email with the admin account's email):
-- insert into public.admins (user_id)
-- select id from auth.users where email = '<ADMIN EMAIL>';

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Totals and the most common conditions (counts only, never who has what)
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'active_users', (select count(*) from public.account_registry r
                      where r.status = 'active'
                        and not exists (select 1 from public.admins a where a.user_id = r.user_id)),
    'deactivated_users', (select count(*) from public.account_registry r
                           where r.status = 'deactivated'),
    'new_this_week', (select count(*) from public.account_registry r
                       where r.created_at >= now() - interval '7 days'
                         and not exists (select 1 from public.admins a where a.user_id = r.user_id)),
    'checkins_this_week', (select count(*) from public.daily_checkins d
                            where d.checkin_date >= current_date - 6),
    'top_conditions', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'count', t.cnt) order by t.cnt desc, t.name)
      from (
        select c.name, count(*) as cnt
        from public.user_conditions uc
        join public.conditions c on c.id = uc.condition_id
        group by c.name
        order by count(*) desc, c.name
        limit 5
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

-- The users list: email and dates only, admin accounts left out
create or replace function public.admin_list_users()
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  status text,
  deactivated_at timestamptz,
  deactivated_by text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return query
    select r.user_id, r.email, r.created_at, r.status, r.deactivated_at, r.deactivated_by
    from public.account_registry r
    where not exists (select 1 from public.admins a where a.user_id = r.user_id)
    order by r.created_at desc;
end;
$$;

-- Delete another user (not yourself, not an admin, only an active account)
create or replace function public.delete_user_as_admin(target uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot delete your own admin account' using errcode = '22023';
  end if;
  if exists (select 1 from public.admins a where a.user_id = target) then
    raise exception 'You cannot delete an admin account' using errcode = '22023';
  end if;
  if not exists (select 1 from public.account_registry r
                  where r.user_id = target and r.status = 'active') then
    raise exception 'User not found or already deactivated' using errcode = 'P0002';
  end if;

  update public.account_registry
     set status = 'deactivated', deactivated_at = now(), deactivated_by = 'admin'
   where user_id = target;

  delete from auth.users where id = target;
end;
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.delete_user_as_admin(uuid) from public, anon;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.delete_user_as_admin(uuid) to authenticated;