# Daywell

**Your daily health guidance, all in one place.**

Daywell is a health-support web application that helps people who live with one or more chronic conditions organize the lifestyle guidance they already received (nutrition, physical activity, sleep and daily habits) into one simple daily plan, and keep track of how they feel over time.

> Daywell is a lifestyle organization and tracking tool. It does not diagnose conditions and does not give medical treatment advice.

Built by a team of four during the **TechTalks Internship Program**.

🔗 **Live application:** https://techtalks-day-well.vercel.app

---

## Table of Contents

1. [The Problem](#the-problem)
2. [Our Solution](#our-solution)
3. [Key Features](#key-features)
4. [Technology Stack](#technology-stack)
5. [Project Management and Collaboration](#project-management-and-collaboration)
6. [Project Structure](#project-structure)
7. [Getting Started](#getting-started)
8. [Team](#team)
9. [Demo](#demo)

---

## The Problem

Managing a chronic condition is rarely about following one doctor's advice. People living with one or more conditions often receive different lifestyle recommendations from different sources: what to eat, how much to move, when to rest, which habits to build.

These instructions usually end up scattered across paper notes, phone notes, calendars, spreadsheets and different apps. When guidance lives in many places:

- it is hard to see the whole day at a glance;
- routines that come from different conditions are easy to forget or to mix up;
- it is difficult to stay consistent, because nothing shows how the week actually went;
- health information (medications, allergies, vaccinations, measurements) is kept separately from the daily routine.

## Our Solution

Daywell brings these pieces into one organized, calm space. A user adds the conditions that apply to them, writes down their routines once, and then sees a clear plan for each day. They can mark steps as done or skipped, record how they feel with a short daily check-in, and look back over the week and the month. Personal health information such as medications, allergies, vaccinations and measurements lives in the same place.

Every user's data is private. The database enforces this with Row Level Security, so a signed-in user can only read and change their own rows.

---

## Key Features

### Account and access
- **Sign up, sign in and sign out** with email and password, using Supabase Auth.
- **Forgot password and reset password** flow by email.
- **Route protection:** pages other than the home, sign-in, sign-up and password pages require a signed-in user.
- **Delete my account:** a user can permanently delete their account and all of their data from Settings.

### Daily plan (Dashboard)
- A **daily list of steps**, grouped by category: Nutrition, Movement, Rest and Personal.
- Steps can be **added, edited and deleted**, with an optional time, a category and a choice of repeat days (specific weekdays, or a one-day step on a chosen date).
- Each step can be marked **done** or **skipped** for the day.
- **Light Day mode:** steps can be marked as essential, so on a harder day the dashboard shows the essential steps first, with a "Show all" option.
- **Progress:** a ring for today's progress (skipped steps are not counted against the user) and a **weekly progress** summary for the last 7 days.

### Daily check-in
- Record **how you feel today**: mood on a five-point scale with optional mood tags (for example Calm, Tired, Anxious).
- Log **symptoms** from a shared list for that day.
- Review recent check-ins.

### Calendar
- A **monthly calendar** showing the days that have a check-in.
- Open any day to see a **summary**: mood, symptoms and how many steps were completed.

### Reminders and goals
- **Reminders:** today's timed steps, sorted by time.
- **Goals:** add personal goals with an optional target and end date, and mark them Active or Done.

### My Health
- **Health Conditions:** choose from a ready-made list of conditions or add your own custom conditions.
- **Medications and Supplements, Allergies and Vaccinations:** a simple record for each, with an optional note.
- **Measurements:** record weight, blood sugar, heart rate and height over time, and see a **line chart** of the values.

### Settings
- Edit first name, last name, optional age and gender.
- Choose a **light or dark theme**, which is saved to the profile.

### Admin dashboard
- A separate admin area, available only to accounts listed in the `admins` table. Admins are added by hand in the database; nobody can become an admin from the app.
- An **overview with totals only** (active users, deactivated users, new users this week, check-ins this week, most selected conditions). It does not show any personal health data.
- A **users list** with filters, and the ability to deactivate (delete) an account, which requires typing the user's email to confirm.
- Admin data is only reachable through SQL functions that check the `admins` table first. Everyone else receives HTTP 403.

### Public home page
- Landing page with a hero section, features, "Who Daywell is for" and an FAQ.

---

## Technology Stack

| Area | Technology | Role in the project |
|---|---|---|
| Framework | **Next.js 16** (App Router) | Pages and backend API routes in one project |
| UI library | **React 19** | Component-based user interface |
| Styling | **CSS Modules** and a global stylesheet | Component-scoped styles and light/dark theme |
| Icons | **lucide-react** | Icons in the navigation and pages |
| Database | **Supabase (PostgreSQL)** | Stores all application data; schema in `database/` |
| Authentication | **Supabase Auth** | Email and password sign-up, sign-in and password reset |
| Data privacy | **Row Level Security (RLS)** | Each user can only access their own rows |
| Supabase clients | `@supabase/supabase-js`, `@supabase/ssr` | Browser and server access to Supabase |
| Validation | **Zod** | Validates API request data |
| Linting | **ESLint** with `eslint-config-next` | Code quality checks |
| Hosting | **Vercel** | Deployment of the live application |
| Version control | **Git and GitHub** | Source code, branches and pull requests |
| Task tracking | **Jira** | Planning and tracking tasks |

The charts on the Measurements page are drawn with plain SVG, without a charting library.

---

## Project Management and Collaboration

- **GitHub:** the repository uses a simple branch model. `main` is the stable version, `dev` combines everyone's work, and each task has its own branch created from `dev` (for example `feature/login-page`). Changes are merged through **pull requests**, which a teammate reviews before merging. Releases to `main` are made with a pull request from `dev`.
- **Jira:** tasks were planned and tracked on a Jira board (project key `SCRUM`), assigned to team members and moved through the board as work progressed.
- **Notion:** see [Information to Confirm](#information-to-confirm).

---

## Project Structure

```
daywell/
├── database/                 SQL scripts that rebuild the whole database (run in order)
│   ├── 01_tables.sql ... 10_measurements.sql
│   └── README.md             Tables, privacy rules and what each script does
├── public/                   Static files and illustrations
├── src/
│   ├── app/                  Pages (App Router) and backend API routes
│   │   ├── page.js           Public home page
│   │   ├── signin/ signup/ forgot-password/ reset-password/
│   │   ├── dashboard/        Daily plan, progress, Light Day mode
│   │   ├── daily-checkin/    Mood, symptoms, recent check-ins
│   │   ├── calendar/         Monthly view and day summary
│   │   ├── reminders/        Today's timed steps
│   │   ├── goals/new/        Add and manage goals
│   │   ├── health-conditions/
│   │   ├── my-health/        medications, allergies, vaccinations
│   │   ├── measurements/     Records and line chart
│   │   ├── settings/         Profile, theme, delete account
│   │   ├── admin/            Admin dashboard
│   │   └── api/              Backend routes (each folder has a route.js)
│   ├── components/           Shared UI (Button, Input, Card, Header, Footer ...)
│   │   ├── auth/             AuthProvider and route protection
│   │   ├── dashboard/        Task row and task editor
│   │   └── health/           Shared page for health records
│   ├── hooks/                useDashboard
│   ├── lib/
│   │   ├── api/              Shared API helpers (auth check, errors, responses)
│   │   └── supabase/         Supabase clients (browser and server)
│   └── services/             Functions the pages use to call the API
├── .env.example              Names of the required environment variables
├── next.config.mjs
└── package.json
```

### API routes

All routes are under `src/app/api/` and, except where noted, require a signed-in user.

| Area | Routes |
|---|---|
| Profile and account | `/api/profile`, `/api/account` |
| Conditions | `/api/conditions`, `/api/user-conditions`, `/api/custom-conditions` |
| Daily plan | `/api/instructions`, `/api/task-completions`, `/api/tracker-logs`, `/api/habit-logs` |
| Check-ins and symptoms | `/api/daily-checkins`, `/api/symptoms`, `/api/symptom-logs` |
| Progress and calendar | `/api/progress/weekly`, `/api/calendar`, `/api/calendar/day` |
| Goals and health | `/api/goals`, `/api/health-records`, `/api/measurements` |
| Admin (admins only) | `/api/admin/me`, `/api/admin/overview`, `/api/admin/users` |
| Test | `/api/health` |

---

## Getting Started

### Prerequisites

- **Node.js** (a current LTS version, 20.9 or later, as required by Next.js 16) and **npm**
- A free **Supabase** account and project
- **Git**

### 1. Clone and install

```bash
git clone https://github.com/farah678334/techtalks-day-well.git
cd techtalks-day-well
npm install
```

### 2. Set up the database

1. Create a new, empty project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** and run the scripts in the `database/` folder **in numerical order**, from `01_tables.sql` to `10_measurements.sql`. Run each script once.
3. See [`database/README.md`](database/README.md) for what each script does, the table list and the privacy rules.

### 3. Configure authentication

In Supabase, go to **Authentication, URL Configuration** and add your local address (and your deployed address, if you deploy) so that sign-up and password-reset links open the right site:

- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/**` and `http://localhost:3000/reset-password`

### 4. Environment variables

Copy the example file and fill in the values from Supabase (**Project Settings, API**):

```bash
cp .env.example .env.local
```

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon (public) key |

Only these two variables are needed. The app does not use a service role key. **Never commit `.env.local` or any Supabase key.**

### 5. Run the project

```bash
npm run dev
```

Open http://localhost:3000. You can check the backend at http://localhost:3000/api/health.

### Other commands

```bash
npm run build    # production build
npm run start    # run the production build
npm run lint     # run ESLint
```

### Creating an admin account (optional)

The admin dashboard is only available to accounts listed in the `admins` table. Sign up normally, then add that account to `admins` by hand in the Supabase SQL Editor (an example is in the comments of `database/09_admin.sql`). Do not commit admin emails or passwords to the repository.

### Deploying

The live version runs on **Vercel**, imported from the GitHub repository (branch `main`) with the same two environment variables set in the Vercel project settings. Add the Vercel address to the Supabase redirect URLs as in step 3.

---

## Team

| Name | Role |
|---|---|
| **Farah Al Abdallah** | Team leader, backend and database (also worked on frontend tasks) |
| **Leen Khalil** | Backend (also worked on some frontend tasks) |
| **Hanin Maarouf** | Frontend |
| **Mariam Al Asadi** | Frontend |

---

## Demo

| | Link |
|---|---|
| **Deployed application** | https://techtalks-day-well.vercel.app |
| **Demo video** | [Add demo video URL here] |

---

## Information to Confirm

These points could not be verified from the code, so please check them before publishing:

- **Notion:** the codebase has no trace of Notion. Add one sentence to the Project Management section if the team used it, or leave it out.
- **Postman:** an earlier version of this README listed Postman as a tool. Add it to the stack table if the team still used it.
- **Demo video URL**, if a video is recorded.
- **Node.js version:** the README says 20.9 or later because Next.js 16 requires it. Confirm the version you ran locally.
- **Project spelling:** the app is written "Day Well" in the repository and package name and "Daywell" elsewhere. Pick one spelling.
- **Team roles:** confirm the wording of each person's role in the Team table.

Delete this section before the final version.