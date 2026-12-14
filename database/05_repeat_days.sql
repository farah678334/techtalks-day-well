-- Repeat days and one-day steps
alter table public.instructions
  add column if not exists repeat_days smallint[] not null default '{0,1,2,3,4,5,6}',
  add column if not exists scheduled_date date;

alter table public.instructions
  add constraint instructions_repeat_days_valid
  check (cardinality(repeat_days) > 0 and repeat_days <@ array[0,1,2,3,4,5,6]::smallint[]);