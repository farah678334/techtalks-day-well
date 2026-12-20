# Day Well database

These SQL scripts rebuild the whole Day Well database in a new, empty
Supabase project. Run them in the Supabase **SQL Editor**, in this order:

| Order | File | What it does |
|---|---|---|
| 1 | `01_tables.sql` | Creates the 12 tables with their keys and rules |
| 2 | `02_rls_policies.sql` | Turns on Row Level Security and sets who can do what |
| 3 | `03_profile_trigger.sql` | Creates a profile automatically when a user signs up |
| 4 | `04_seed_conditions_symptoms.sql` | Adds the 19 conditions and 15 symptoms |
| 5 | `05_repeat_days.sql` | Adds `repeat_days` (which weekdays an instruction repeats) and `scheduled_date` (one-day steps) to `instructions` |
| 6 | `06_mood_and_profile.sql` | Adds mood (`mood_level` 1 to 5 and `mood_tags`) to `daily_checkins`, and `age`, `gender` and `theme` (light or dark) to `profiles` |
| 7 | `07_health_records.sql` | Creates the `health_records` table (medications, allergies, vaccinations) with its grants and RLS policy |
| 8 | `08_account_delete.sql` | Account deletion: cascade deletes, the `account_registry` table, and `delete_my_account()`. Run it on an existing database. |
| 9 | `09_admin.sql` | The `admins` table and the admin functions (overview, users list, delete user). Run it after 08. |
| 10 | `10_measurements.sql` | Creates the `measurements` table (weight, blood sugar, heart rate, height) with its grants and RLS policy |

To run one: open the SQL Editor, click **New query**, paste the file, click **Run**.
Run each script once. Running scripts 1 to 3 or 5 to 10 again on an existing database
fails with "already exists". Script 4 is safe to run twice.

The scripts contain no passwords, keys or test users.

## Tables

| Table | Purpose |
|---|---|
| `profiles` | One row per user (first name, last name, optional `age` and `gender`, and `theme` which is `light` or `dark`). Same id as the login. Created by the trigger. |
| `conditions` | Shared list of 19 health conditions (read only) |
| `symptoms` | Shared list of 15 symptoms (read only) |
| `user_conditions` | The conditions a user picked |
| `custom_conditions` | Conditions a user typed themselves (private) |
| `instructions` | A user's routines. `instructions_type` is `schedule` or `tracker`. `is_essential` is used by Light Day Mode. `category` is one of `Nutrition`, `Movement`, `Rest` or `Personal` (default `Personal`). `repeat_days` lists the weekdays it repeats on (0 to 6, default every day). `scheduled_date` is set for a one-day step.  |
| `task_completions` | Done or Skipped for a scheduled instruction on a date (one per instruction per day) |
| `tracker_logs` | Amounts recorded for tracker instructions |
| `habit_logs` | One log per habit per day |
| `daily_checkins` | One check-in per user per day. `energy_level` is 1 (Low), 2 (Okay) or 3 (Good). `mood_level` is 1 to 5 and `mood_tags` is a list of tags (both optional). |
| `symptom_logs` | A symptom added to a check-in. Owned through the check-in (no `user_id`). |
| `goals` | A user's own goals for the Add a Goal page: `title`, optional `target` and `end_date`, and `status` (`Active` or `Done`, default `Active`). |
| `account_registry` | One row per account: email, created date, `active` or `deactivated`, and who deactivated it. The row stays after the account is deleted. Not readable from the browser, only through the admin API. |
| `admins` | The accounts that are admins. A user can only read their own row, and nobody can change it from the app. Add an admin by hand in the SQL Editor. |
| `health_records` | A user's medications, allergies and vaccinations for the My health page: `type` (`medication`, `allergy` or `vaccination`), `name`, optional `note` |
| `measurements` | Numbers a user records over time for the Measurements page: `type` (`weight`, `blood_sugar`, `heart_rate` or `height`), `value` (greater than 0), `unit`, `measured_on` and an optional `note` |

## Privacy rules (RLS)

- Logged-out visitors (`anon`) have no access to any table.
- Logged-in users (`authenticated`) can only see and change their own rows.
- `conditions` and `symptoms` can be read by logged-in users but not changed.
- `task_completions`, `tracker_logs` and `symptom_logs` check ownership through
  their parent row (the instruction or the check-in).

## Behaviour to know about

- Deleting an instruction also deletes its task completions and tracker logs.
- Deleting a check-in also deletes its symptom logs.
- Deleting an account deletes all of its data (every user table cascades). Its row in `account_registry` stays, marked `deactivated` by `user`, `admin` or `system`.
- Admin data is only available through SQL functions that check the `admins` table first. Everyone else gets "forbidden" (HTTP 403).
- The same symptom can be added to a check-in only once.
- Sign up should send `first_name` and `last_name` in `options.data`. If it does
  not, the profile names start empty and are edited with `PATCH /api/profile`.
- Deleting an account also deletes its health records (`on delete cascade` on `health_records.user_id`).
- Deleting an account also deletes its measurements (`on delete cascade` on `measurements.user_id`).

## Changes made after the first version

These are already included in the scripts above. They are listed so the history
is clear when you read the project:

- Default `now()` on `profiles.created_at`.
- `on delete cascade` on `task_completions` and `tracker_logs` (instruction id).
- `instructions.is_essential` (boolean, default false) for Light Day Mode.
- `instructions.category` (text, default `Personal`, one of Nutrition, Movement, Rest, Personal) for the category shown in the app.
- Energy limit 1 to 3 on `daily_checkins.energy_level`.
- `on delete cascade` on `symptom_logs.checkin_id`.
- `goals` table (own rows only, `user_id` with `on delete cascade`, status check).
- `health_records` table (own rows only, `user_id` with `on delete cascade`, type check) in `07_health_records.sql`.
- `measurements` table (own rows only, `user_id` with `on delete cascade`, type and value checks) in `10_measurements.sql`.
- `instructions.repeat_days` and `instructions.scheduled_date` for repeating days and one-day steps in `05_repeat_days.sql`.
- Mood (`daily_checkins.mood_level` and `mood_tags`) and `profiles.age`, `gender` and `theme` in `06_mood_and_profile.sql`.

## Note

The constraint on `daily_checkins.user_id` was first named `daily_checkins_uder_id_fkey`
(a typo from the first version). `08_account_delete.sql` renames it to
`daily_checkins_user_id_fkey`.