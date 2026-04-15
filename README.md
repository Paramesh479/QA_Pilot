# QA Pilot — Test Case Manager

A cloud-based, full-stack QA test case management tool built for QA engineers. Replace messy spreadsheets with a clean, structured workspace to write, organize, and execute test cases — with live reports your team will actually read.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Running Locally](#running-locally)
- [Usage Guide](#usage-guide)
- [Database Schema](#database-schema)
- [Important Notes](#important-notes)

---

## Project Overview

QA Pilot lets QA engineers:

- Organize test cases into projects (by feature, module, or sprint)
- Track every test case status — **Pass**, **Fail**, **Blocked**, **Not Run**
- Create test runs per release/sprint and record run-specific results independently from the master test suite
- View live donut charts and export plain-text QA reports
- Invite teammates by email to collaborate on shared projects

All data is stored in Supabase (PostgreSQL) with Row Level Security — each user's data is fully isolated by default.

---

## Key Features

### Authentication
- Sign up and sign in with email and password via Supabase Auth
- Duplicate email detection on sign-up with a clear error message
- Forgot password flow — sends a reset link to the user's email
- Secure password reset page (`/reset-password`) — updates password and redirects to sign in
- Landing page at `/` for unauthenticated users; protected routes redirect to login

### Projects
- Create, edit, and delete projects
- Per-project progress bar showing Pass / Fail / Blocked / Not Run breakdown at a glance
- Test case count badge on each project card
- Invite teammates by email using a Supabase Edge Function (`invite-member`)

### Test Cases
- Add, edit, delete, and duplicate test cases
- Fields: title, description, steps, expected result, priority, status, tags, notes, bug report URL
- **Priority levels:** High / Medium / Low (color-coded)
- **Status levels:** Not Run / Pass / Fail / Blocked
- Auto color-coded tags (comma-separated input)
- Bug report URL field — shown only when status is Fail or Blocked
- Search test cases by title
- Filter by status and by tag
- Sort by: Newest, Oldest, Title (A–Z), Priority (High → Low)
- Import test cases in bulk from **Excel (.xlsx)** or **CSV** files
- Export all test cases to **CSV**

### Test Runs
- Create named test runs per release or sprint
- Each run tracks results independently from the master test case status — historical runs stay accurate
- Open a run to execute: mark each test case Pass / Fail / Blocked / Not Run with optional per-run notes

### Dashboard & Reports
- Summary stat cards: total projects, total tests, passed, failed, blocked, not run
- Per-project donut charts (Recharts) showing live execution breakdown
- Export a QA report as a `.txt` file, copy to clipboard, or share via the Web Share API (mobile/modern browsers)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite 8 |
| Styling | Tailwind CSS v3 |
| Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth |
| Backend Logic | Supabase Edge Functions (Deno) |
| Charts | Recharts |
| Excel Import/Export | xlsx |
| Routing | React Router DOM v7 |
| Testing | Vitest + Testing Library |

---

## Project Structure

```
QA_Pilot_Sirpi/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   └── hero.png
│   ├── components/
│   │   ├── Navbar.jsx              # Top navigation bar with sign out
│   │   └── StatusBadge.jsx         # Colored badge — Pass / Fail / Blocked / Not Run
│   ├── lib/
│   │   └── supabase.js             # Supabase client (reads env vars)
│   ├── pages/
│   │   ├── Login.jsx               # Landing page + sign in / sign up / forgot password modal
│   │   ├── ResetPassword.jsx       # Password reset confirmation (linked from email)
│   │   ├── Dashboard.jsx           # Overall stats + per-project donut charts + export report
│   │   ├── Projects.jsx            # Project list — create / edit / delete / share
│   │   ├── TestCases.jsx           # Test case management — add / edit / delete / import / export
│   │   ├── TestRuns.jsx            # List of test runs per project
│   │   └── TestRunDetail.jsx       # Execute a run — mark each test case result with notes
│   ├── test/
│   │   └── setup.js                # Vitest global setup
│   ├── App.jsx                     # Routes, auth guard, PASSWORD_RECOVERY handler
│   ├── main.jsx                    # Entry point
│   └── index.css                   # Tailwind CSS directives
├── supabase/
│   └── functions/
│       └── invite-member/
│           └── index.ts            # Edge Function — sends project invite email
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## Setup & Installation

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A [Supabase](https://supabase.com/) account with a project created

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd QA_Pilot_Sirpi
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root and set the following variables:

| Variable | Description | Where to find it |
|---|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL | Supabase dashboard → **Settings → API → Project URL** |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon / public key | Supabase dashboard → **Settings → API → anon public** |
| `VITE_SITE_URL` | Base URL of the app (used in password reset emails) | Your local dev URL or deployed URL in production |

> Never commit your `.env` file. It is listed in `.gitignore`.

### 4. Set up the Supabase database

Run the following SQL in your Supabase **SQL Editor** to create all required tables and Row Level Security policies:

```sql
-- Projects
create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table projects enable row level security;
create policy "Users manage own projects" on projects for all using (auth.uid() = user_id);

-- Test Cases
create table test_cases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  title text not null,
  description text,
  steps text,
  expected_result text,
  priority text default 'Medium',
  status text default 'Not Run',
  tags text[],
  notes text,
  bug_url text,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table test_cases enable row level security;
create policy "Users manage own test cases" on test_cases for all using (auth.uid() = user_id);

-- Test Runs
create table test_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  name text not null,
  description text,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table test_runs enable row level security;
create policy "Users manage own test runs" on test_runs for all using (auth.uid() = user_id);

-- Test Run Results
create table test_run_results (
  id uuid primary key default gen_random_uuid(),
  test_run_id uuid references test_runs(id) on delete cascade not null,
  test_case_id uuid references test_cases(id) on delete cascade not null,
  status text default 'Not Run',
  notes text,
  user_id uuid references auth.users(id) on delete cascade
);
alter table test_run_results enable row level security;
create policy "Users manage own results" on test_run_results for all using (auth.uid() = user_id);

-- Project Members (team sharing)
create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade not null,
  invited_email text not null,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  unique(project_id, invited_email)
);
alter table project_members enable row level security;
create policy "Owners manage members"
  on project_members for all
  using (exists (
    select 1 from projects
    where id = project_members.project_id
    and user_id = auth.uid()
  ));
create policy "Members see own invites"
  on project_members for select
  using (invited_email = auth.email());
```

### 5. (Optional) Deploy the Edge Function for team invites

To enable invite emails when sharing a project:

```bash
npx supabase login
npx supabase functions deploy invite-member
```

---

## Running Locally

```bash
npm run dev
```

Open your local dev URL in your browser (default: port 5173).

### Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests in watch mode |
| `npm run test:run` | Run tests once (CI mode) |

---

## Usage Guide

### Getting Started

1. Open the app — you'll see the landing page.
2. Click **Get Started** or **Sign Up** to create an account.
3. After signing in, go to **Projects** and create your first project (e.g., "Login Module").
4. Open the project and start adding test cases.

### Managing Test Cases

- Click **+ Add Test Case** to open the form.
- Fill in the title, steps, expected result, priority, and optionally tags, notes, and a bug URL.
- Use **Duplicate** to quickly clone a test case with all the same fields.
- **Search** by title or use the **Status** and **Tag** filters to narrow the list.
- Change the **Sort** order by newest, oldest, title, or priority.

### Importing Test Cases

1. Prepare an `.xlsx` or `.csv` file with the following column headers (case-insensitive):

   | Column | Description |
   |---|---|
   | `title` | Test case title (required) |
   | `description` | Brief description |
   | `steps` | Steps to reproduce |
   | `expected_result` | What should happen |
   | `priority` | High / Medium / Low |
   | `status` | Not Run / Pass / Fail / Blocked |
   | `tags` | Comma-separated tags |
   | `notes` | Additional notes |
   | `bug_url` | Bug report URL |

2. Click **Import** on the test cases page and upload the file. Unrecognized columns are safely ignored. Rows with no `title` are skipped.

### Exporting

- **CSV export** — click **Export CSV** on the test cases page to download all cases for the project.
- **QA Report** — click **Export Report** on the Dashboard to preview a plain-text summary, then download as `.txt`, copy to clipboard, or share via the Web Share API.

### Running Tests (Test Runs)

1. Navigate to a project and open **Test Runs**.
2. Click **New Run** and give it a name (e.g., "Sprint 12 Release").
3. Open the run — mark each test case as Pass, Fail, Blocked, or Not Run with optional per-run notes.
4. Run results are stored independently so previous runs are never modified.

### Forgot Password

1. Click **Sign In** → **Forgot password?** (link below the password field).
2. Enter your email and click **Send Reset Link**.
3. Check your inbox and click the link — you'll land on the **Set a new password** page.
4. Enter and confirm your new password. You'll be signed out and redirected to Sign In automatically.

### Sharing a Project

1. On the Projects page, click the **share icon** on any project card.
2. Enter a teammate's email address and click **Invite**.
3. An invite email is sent via the Supabase Edge Function (must be deployed separately — see Step 5 in Setup).

---

## Database Schema

| Table | Purpose |
|---|---|
| `projects` | Organizes test cases by feature or module, owned by a user |
| `test_cases` | Individual test cases with status, priority, tags, notes, and bug URL |
| `test_runs` | Named test execution sessions (e.g., per sprint or release) |
| `test_run_results` | Per-run results for each test case, stored independently from master status |
| `project_members` | Email-based team sharing — tracks who has been invited to each project |

All tables have **Row Level Security (RLS)** enabled. Users can only read and write their own data.

---

## Important Notes

- **Environment variables** — never commit your `.env` file. The Supabase anon key is safe for browser use but should still be kept out of version control.
- **`VITE_SITE_URL`** — must match your deployed domain in production so password reset email links redirect correctly.
- **Duplicate email sign-up** — Supabase silently accepts duplicate registrations without an error. QA Pilot detects this via the `identities` array on the response and shows: *"An account with this email already exists. Please sign in instead."*
- **Password reset flow** — the `PASSWORD_RECOVERY` Supabase auth event is intercepted in `App.jsx` and redirects to `/reset-password` instead of the Dashboard.
- **Team sharing** — the `invite-member` Edge Function must be deployed to your Supabase project for invite emails to work. The member is still added to the project in the database even if the email fails.
- **Deployment** — deploy to [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/) with no code changes. Set the three environment variables in your hosting dashboard.

---

Built with React, Vite, Tailwind CSS, and Supabase.
