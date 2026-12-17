# CodeAlpha_ProjectManagementTool (TeamTrack)

**TeamTrack** is a lightweight, full-stack project management web application built for the **CodeAlpha Full Stack Development Internship, Task 2 (Project Management Tool)**. Teams can create projects, invite members, create and assign tasks with priorities and deadlines, track progress, and see statistics on a dashboard.

**Repository:** https://github.com/esau2003/codealpha_tasks (this project is in the folder `Task2_ProjectManagementTool`)
**Author:** Natumanya Esau, Full Stack Development Intern, CodeAlpha (20 November 2026 to 20 December 2026)
**Testing report:** [`testing_report.md`](testing_report.md)

## Problem statement
Small teams often track work in chat messages, spreadsheets and memory. Tasks get lost, nobody is sure who owns what, deadlines slip, and managers cannot see how far a project has progressed.

## Objectives
- Build a complete full-stack project management tool that satisfies CodeAlpha Task 2.
- Let users register, log in securely and manage their own projects and teams.
- Let teams create, assign, prioritise, schedule and track tasks (Pending, In Progress, Completed).
- Show progress statistics per project and across all of a user's projects.
- Enforce access rules on the server so people only see and change what they are allowed to.
- Keep the code lightweight, readable and well documented.

## Features
| Requirement | Implemented as |
|---|---|
| 1. Registration and login | Register and login pages; server-side validation; duplicate email protection |
| 2. Secure authentication and sessions | bcrypt hashing, MySQL-backed sessions, httpOnly SameSite cookies, session regeneration on login, CSRF tokens, login rate limiting, strict Content-Security-Policy |
| 3. Create, edit, delete projects | Projects page and project header (edit and delete are owner-only; deleting removes its tasks and memberships) |
| 4. Create, assign, update, delete tasks | Task modal with assignee list limited to project members; quick status change from the list; delete by the project owner or the task's creator |
| 5. Deadlines and priorities | Deadline date and Low/Medium/High priority on every task; overdue tasks are highlighted |
| 6. Track progress | Pending, In Progress, Completed; completion time recorded and cleared if a task is reopened |
| 7. Team member management | Owner adds members by the email they registered with and removes them (their tasks become unassigned); members can leave |
| 8. Dashboard with statistics | Project count, task totals, in-progress, completed, overdue, overall progress bar, my open tasks, per-project progress; each project page has its own statistics |
| 9. Search and filter | Projects: search text and status. Tasks: search text, status, priority, assignee (anyone, me, unassigned, a person), overdue only, and sorting |
| 10. Responsive, user-friendly UI | Bootstrap 5 layout for phones, tablets and desktops; loading skeletons, empty states, error states with retry, success toasts, inline form errors |

## Technology stack
HTML5, CSS3, JavaScript (ES modules), Bootstrap 5.3 and Bootstrap Icons (served locally, no CDN), Node.js, Express 4, MySQL with `mysql2` (connection pool), `bcrypt`, `express-session` with `express-mysql-session`, `helmet`, `express-rate-limit`, `dotenv`.

## System requirements
| Item | Requirement |
|---|---|
| Node.js | 18 or newer (developed and tested on 22) |
| Database | MySQL 8 or MariaDB 10.4+ |
| Browser | Any modern browser (tested in Chromium) |
| Disk / RAM | About 150 MB for dependencies; 512 MB RAM is enough |
| Network | Internet only for `npm install` |

## Project structure
```
Task2_ProjectManagementTool/
├── config/db.js            MySQL connection pool
├── controllers/            auth, projects, tasks, dashboard
├── middleware/             auth.js (login + project membership + owner checks), csrf.js, errors.js
├── models/                 SQL queries (user, project, task)
├── routes/                 URL -> controller mapping
├── utils/validate.js       input validation helpers
├── public/                 static frontend: *.html, css/style.css, js/ (api.js, ui.js, layout.js, one script per page)
├── database/               schema.sql, seed.sql, setup.js
├── tests/api.test.js       automated API tests
├── docs/                   screenshots and database evidence
├── server.js  .env.example  .gitignore  package.json  README.md  testing_report.md
```

## Setup

### 1. Get the code
```bash
git clone https://github.com/esau2003/codealpha_tasks.git
cd codealpha_tasks/Task2_ProjectManagementTool
npm install
```

### 2. Create the database
**phpMyAdmin (XAMPP/WAMP):** start MySQL, open `http://localhost/phpmyadmin`, click **Import**, choose `database/schema.sql`, then **Go**. Then import `database/seed.sql` the same way.

**Command line:**
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```
**Or one command** (after step 3): `npm run db:setup`

> `schema.sql` **drops and recreates** the `codealpha_pm` database. Do not run it on a database whose data you want to keep. Demo dates in `seed.sql` are relative to the day you import it, so the dashboard always looks current.

### 3. Configure environment variables
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `.env`: set `DB_USER`, `DB_PASSWORD` (XAMPP's default password is empty) and `SESSION_SECRET`. Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
`.env` is git-ignored, so credentials are never pushed.

### 4. Run
```bash
npm start            # or: npm run dev   (auto-restarts on changes)
```
Open **http://localhost:3001**. (This app uses port 3001 so it can run next to Task 1 on port 3000.) Health check: `http://localhost:3001/api/health`.

## Demo accounts
All three use the password **`Demo@12345`**.

| Name | Email | Notes |
|---|---|---|
| Grace Nakato | `grace@teamtrack.test` | Owns Website Redesign and Office Network Upgrade; member of Mobile App Launch |
| Brian Okello | `brian@teamtrack.test` | Owns Mobile App Launch; member of Website Redesign |
| Sarah Namukasa | `sarah@teamtrack.test` | Member of Website Redesign |

These are demo credentials only. Registration and login are rate limited to 10 attempts per 15 minutes per IP; if that blocks you during a demo, restart the server or set `AUTH_RATE_LIMIT=100` in `.env`.

## User instructions
1. **Register** or log in. You land on your **Dashboard**.
2. **Projects -> New project**: give it a name, optional description, status and deadline. You become its owner.
3. Open the project. On the **Tasks** tab choose **Add task**: set title, priority, status, deadline and who it is assigned to.
4. Change a task's status from the dropdown on its row. Use the search box and filters to find tasks (status, priority, assignee, overdue) and the sort menu to order them.
5. On the **Team** tab (owner only) enter a teammate's email to add them. They must already have an account. Members can see the project, create and update tasks, and leave the project.
6. The owner can **Edit** or **Delete** the project from its header. Deleting a project deletes its tasks.

## API overview
Base path `/api`. Write requests (POST/PUT/PATCH/DELETE) must send an `X-CSRF-Token` header (from `GET /api/csrf-token`); the bundled frontend does this automatically. Errors return `{ "error": "...", "details": { "field": "..." } }`.

| Area | Endpoint | Who |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | public / logged in |
| Dashboard | `GET /dashboard` | logged in |
| Projects | `GET /projects` (`search`, `status`), `POST /projects`, `GET /projects/:id` | logged in (members only for `:id`) |
| | `PUT /projects/:id`, `DELETE /projects/:id` | project owner |
| Team | `GET /projects/:id/members` | members |
| | `POST /projects/:id/members` (body `email`) | owner |
| | `DELETE /projects/:id/members/:userId` | owner, or a member removing themselves |
| Tasks | `GET /projects/:id/tasks` (`search`, `status`, `priority`, `assignee`, `overdue`, `sort`), `POST /projects/:id/tasks` | members |
| | `PUT /tasks/:id`, `PATCH /tasks/:id/status` | members of the task's project |
| | `DELETE /tasks/:id` | project owner or task creator |

Non-members always receive **404** for a project or task, so the existence of other people's data is not revealed.

## Testing
```bash
npm test
```
Runs 22 automated API tests (MySQL must be running with the schema and seed loaded). They create their own temporary users and projects and clean up afterwards.

**Verified during development** (MariaDB 10.11, Node 22, headless Chromium):
- 22 of 22 automated API tests pass.
- 48 of 48 scripted browser checks pass on two consecutive clean runs, covering registration, projects, tasks, filters, team management, permissions and mobile layout. The browser reported zero console errors and zero Content-Security-Policy violations.
- Not tested: MySQL 8 itself, Firefox and Safari, real mobile devices, load or performance.

See [`testing_report.md`](testing_report.md) for each test, expected result, actual result and status.

## How the main parts work
**Authentication.** Passwords are hashed with bcrypt (10 rounds); only the hash is stored. On login the session ID is regenerated (prevents session fixation). Sessions are stored in MySQL; the cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production. Wrong email and wrong password return the same message, and unknown emails cost the same time, so accounts cannot be enumerated.

**Authorization.** `loadProject` in `middleware/auth.js` joins `project_members` to confirm the logged-in user belongs to the project, otherwise 404. `requireOwner` guards edit, delete and team changes. Tasks are loaded the same way through the task's project. Assignees must be members of the same project (checked on the server).

**CSRF, SQL injection, XSS.** A per-session token is required in the `X-CSRF-Token` header on every write. All SQL uses `?` placeholders. Every dynamic value is escaped before it is inserted into the page, and a strict Content-Security-Policy allows only the site's own scripts and styles. Progress-bar widths are applied from JavaScript instead of inline `style` attributes for that reason.

**Progress statistics.** SQL `COUNT` and `SUM` expressions compute totals, completed, in-progress, pending and overdue per project and for the dashboard. "Overdue" means the deadline is before today (database date) and the task is not completed. Percent complete is completed divided by total.

**Roles.** `owner` can edit and delete the project and manage the team; `member` can view the project and create, edit and update tasks. A task can be deleted by the owner or by whoever created it.

**Frontend.** Static pages plus small ES modules. `api.js` wraps `fetch` (CSRF header, errors), `ui.js` holds shared helpers, `layout.js` renders the navbar and redirects guests away from protected pages. Lists ignore out-of-date responses so a slow older request can never overwrite newer filter results.

## Screenshots
Captured from the running application using only demo accounts. Full set in [`docs/screenshots/`](docs/screenshots/); database evidence in [`docs/database-evidence.txt`](docs/database-evidence.txt).

| | |
|---|---|
| **Landing** ![Landing](docs/screenshots/01-landing.png) | **Registration validation** ![Register](docs/screenshots/02-register-validation.png) |
| **Login** ![Login](docs/screenshots/03-login.png) | **Dashboard** ![Dashboard](docs/screenshots/04-dashboard.png) |
| **Projects** ![Projects](docs/screenshots/05-projects.png) | **Project tasks** ![Tasks](docs/screenshots/06-project-tasks.png) |
| **Filter: high priority** ![Filter](docs/screenshots/07-filter-priority-high.png) | **Add task** ![Add task](docs/screenshots/08-add-task.png) |
| **Team** ![Team](docs/screenshots/09-team.png) | **Edit project** ![Edit project](docs/screenshots/10-edit-project.png) |
| **Mobile dashboard** ![Mobile dashboard](docs/screenshots/11-mobile-dashboard.png) | **Mobile project** ![Mobile project](docs/screenshots/12-mobile-project.png) |

## Known limitations
- Members are added by email and must already have an account; there are no email invitations or notifications.
- No password reset or email verification.
- One owner per project; ownership cannot be transferred.
- Tasks have no comments, attachments or sub-tasks, and there is no drag-and-drop board.
- "Overdue" uses the database server's date, so it follows the server's timezone.
- Sessions use a MySQL store (fine for demos and small teams).
- Tested on MariaDB and Chromium only (see Testing).

## Future improvements
Email invitations and reminders, password reset, ownership transfer, task comments and attachments, a drag-and-drop board view, activity history, calendar view and CSV export.

---
Built for the CodeAlpha Full Stack Development Internship.
