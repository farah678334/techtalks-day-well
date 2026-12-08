-- 03_profile_trigger.sql
-- Creates a profile row automatically when a user signs up.
-- Run this third. The frontend must never insert into profiles itself.
--
-- If sign up sends first_name / last_name in options.data, they are copied
-- into the profile. If not, the names start empty and the user can edit
-- them later with PATCH /api/profile.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
