-- Mood in daily check-ins (1 = very low ... 5 = very good)
alter table public.daily_checkins
  add column if not exists mood_level smallint,
  add column if not exists mood_tags text[] not null default '{}';

alter table public.daily_checkins
  add constraint daily_checkins_mood_level_check
  check (mood_level is null or (mood_level >= 1 and mood_level <= 5));

-- More profile fields
alter table public.profiles
  add column if not exists age smallint,
  add column if not exists gender text,
  add column if not exists theme text not null default 'light';

alter table public.profiles
  add constraint profiles_age_check
    check (age is null or (age >= 1 and age <= 120)),
  add constraint profiles_gender_check
    check (gender is null or gender in ('female', 'male', 'other', 'prefer_not_to_say')),
  add constraint profiles_theme_check
    check (theme in ('light', 'dark'));