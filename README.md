
  A web-based platform for QA teams to manage, track, and report on software test cases — replacing messy spreadsheets with a clean, structured tool.                   
  ---                                                                                                                                Features : 

  Authentication
  - Secure sign up / sign in with email & password
  - Each user sees only their own data

  Projects
  - Create and organize test cases into projects
  - Edit project name & description
  - Delete projects
  - Invite team members to collaborate (Share)

  Test Cases
  - Add, edit, delete, and duplicate test cases
  - Track status — Pass / Fail / Blocked / Not Run
  - Set priority — High / Medium / Low
  - Add tags, notes, and bug report URLs
  - Search test cases by title
  - Sort by newest, oldest, title, or priority
  - Import test cases from Excel/CSV files
  - Export test cases to CSV

  Test Runs
  - Create test runs per release or sprint
  - Execute runs — mark each test case Pass/Fail/Blocked with notes
  - Tracks run-specific results separately from the master test case status

  Dashboard & Reports
  - Overview stat cards — total projects, total tests, pass/fail/blocked counts
  - Per-project donut charts showing test execution breakdown
  - Export full QA report as a .txt file (download, copy, or share)

  ---
  Tech Stack

  ┌─────────────────────┬──────────────────────────┐
  │        Layer        │        Technology        │
  ├─────────────────────┼──────────────────────────┤
  │ Frontend            │ React + Vite             │
  ├─────────────────────┼──────────────────────────┤
  │ Styling             │ Tailwind CSS             │
  ├─────────────────────┼──────────────────────────┤
  │ Database            │ Supabase (PostgreSQL)    │
  ├─────────────────────┼──────────────────────────┤
  │ Authentication      │ Supabase Auth            │
  ├─────────────────────┼──────────────────────────┤
  │ Charts              │ Recharts                 │
  ├─────────────────────┼──────────────────────────┤
  │ Excel Import/Export │ xlsx library             │
  ├─────────────────────┼──────────────────────────┤
  │ Routing             │ React Router DOM         │
  ├─────────────────────┼──────────────────────────┤
  │ Testing             │ Vitest + Testing Library │
  └─────────────────────┴──────────────────────────┘

  ---
  

  - Cloud-based — accessible from any browser, nothing to install
  - Role-based data isolation — each user's projects are private
  - Team collaboration — share projects with teammates
  - Traceability — every test case linked to a bug URL, every run tracked separately per sprint
  - Exportable reports — one-click download for stakeholder reporting
  - Built to scale — PostgreSQL backend via Supabase, can handle large teams and thousands of test cases