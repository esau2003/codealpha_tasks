# Testing Report: CodeAlpha Project Management Tool (TeamTrack)

**Tester:** Natumanya Esau (tests written and executed with the help of an AI coding assistant)
**Date of test run:** 22 November 2026
**Environment:** Ubuntu 24.04 (sandbox), Node.js 22.23, MariaDB 10.11 (MySQL-compatible), headless Chromium via Puppeteer
**Method:** (1) 22 automated API tests, `npm test`; (2) a scripted browser test of the real pages (48 checks) that also records console errors, Content-Security-Policy violations and failed requests. All runs started from a freshly seeded database.

**Result summary:** API tests 22 passed, 0 failed. Browser checks 48 passed, 0 failed (two consecutive clean runs). Browser console errors, CSP violations, failed requests: none.

Type key: **API** = automated test in `tests/api.test.js`; **UI** = browser test of the rendered pages.

## A. Authentication and security
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 1 | Registration | Register with valid details | Account created, user logged in, redirected to dashboard | As expected | API, UI | Pass |
| 2 | Password hashing | Register, read `users.password_hash` | bcrypt hash, never the plain password | Hash starts with `$2b$`, length 60 | API | Pass |
| 3 | Registration validation | Short name, bad email, weak password | 400 with a message per field; inline errors in the form | As expected | API, UI | Pass |
| 4 | Password confirmation | Enter two different passwords | Blocked with a message | "Passwords do not match" shown | UI | Pass |
| 5 | Duplicate email | Register the same email twice (different case) | 409 | 409 | API | Pass |
| 6 | Login / session / logout | Login, `/auth/me`, logout, `/auth/me` | User after login, `null` after logout | As expected | API, UI | Pass |
| 7 | Wrong credentials | Wrong password; unknown email | 401, same message for both | Same message | API | Pass |
| 8 | CSRF protection | POST without `X-CSRF-Token` | 403 | 403 | API | Pass |
| 9 | Login required | Call projects, tasks and dashboard APIs as a guest | 401 | 401 on all | API | Pass |
| 9b | Rate limiting | Server started with a limit of 3; five wrong logins in a row | First 3 get 401, then 429 | 401, 401, 401, 429, 429 | Manual (curl) | Pass |
| 10 | Page protection | Guest opens dashboard and project pages | Redirected to login (with return path) | As expected | UI | Pass |

## B. Projects
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 11 | Create project | Fill the New project form | Project created; opens its page; user is owner | As expected | API, UI | Pass |
| 12 | Project validation | Empty name; bad status; invalid date | 400 / inline errors | As expected | API, UI | Pass |
| 13 | Edit project | Change name and status | Saved and shown | Header shows new name and "On hold" | API, UI | Pass |
| 14 | Delete project | Delete as owner | Removed; later requests return 404 | As expected | API | Pass |
| 15 | Search and filter projects | Search by text; filter by status | Only matching projects of mine | As expected; other users' projects never appear | API, UI | Pass |
| 16 | Project cards | Open Projects page | Name, status, task progress, members, deadline | As expected | UI | Pass |

## C. Authorization and team management
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 17 | Non-members blocked | Stranger reads/edits/deletes a project or its tasks | 404 | 404 on all | API | Pass |
| 18 | Owner-only actions | Member tries to edit/delete the project or add a member | 403 | 403 | API | Pass |
| 19 | UI hides owner controls | Member opens the project | No Edit/Delete buttons; no Add-member form | As expected | UI | Pass |
| 20 | Add member | Add by email; unknown email; duplicate; invalid email | 201; 404; 409; 400 | As expected (error shown under the field) | API, UI | Pass |
| 21 | Remove member / leave | Owner removes a member; member leaves; try to remove the owner | Allowed; allowed; 400 | As expected | API, UI | Pass |
| 22 | Member cannot remove others | Member calls remove on another member | 403 | 403 | API, UI | Pass |
| 23 | Tasks unassigned on removal | Remove a member who has tasks | Their tasks become unassigned | As expected | API | Pass |

## D. Tasks
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 24 | Create task | Title, priority, deadline, assignee | Created and listed; defaults applied (medium, pending, unassigned) | As expected | API, UI | Pass |
| 25 | Task validation | Short title, invalid priority/status/date, assignee outside the project | 400 / inline errors | As expected | API, UI | Pass |
| 26 | Edit task | Change title and priority | Saved | As expected | API, UI | Pass |
| 27 | Progress tracking | Pending -> In progress -> Completed -> Pending | Status changes; completion time set then cleared; invalid status rejected | As expected | API, UI | Pass |
| 28 | Progress statistics | 4 tasks (1 done, 1 working, 2 pending, 1 overdue) | Total 4, 25% complete, overdue 1; UI cards update after a status change | As expected | API, UI | Pass |
| 29 | Filters | Status, priority, assignee (me/unassigned), overdue, search | Only matching tasks; completed tasks never "overdue" | As expected | API, UI | Pass |
| 30 | Sorting | Sort by deadline, priority | Correct order (High first for priority) | As expected | API, UI | Pass |
| 31 | Empty states | No tasks; no filter matches | Helpful empty-state messages | As expected | UI | Pass |
| 32 | Delete task | As creator; as owner; as another member; as a stranger | Allowed; allowed; 403; 404 | As expected | API, UI | Pass |
| 33 | Overdue highlight | Task with a past deadline | Shown in red as overdue | As expected | UI | Pass |

## E. Dashboard and interface
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 34 | Dashboard (new user) | Open dashboard with no projects | Zero stats and empty states | As expected | API, UI | Pass |
| 35 | Dashboard (with data) | Open dashboard with projects and tasks | Totals, overall progress, my open tasks, per-project progress | As expected | API, UI | Pass |
| 36 | Demo accounts | Log in as the seeded demo users | Dashboard and seeded projects/tasks appear | As expected | API, UI | Pass |
| 37 | Unknown project | Open a project that does not exist | "Project not found" state | As expected | UI | Pass |
| 38 | Responsive layout | Open dashboard and project at 390 px width | No horizontal scrolling | No overflow | UI | Pass |
| 39 | Database connectivity | `GET /api/health`; wrong DB password at start-up | `connected`; clear error and exit | As expected | API, manual | Pass |

## Defects found during testing (all fixed)
1. **Toasts blocked buttons.** The "saved/removed" notification floated over buttons (for example "Add to project"), so a click during the next few seconds hit the notification instead. Found by the browser test; toasts now let clicks pass through.
2. **Stale list results.** Changing two filters quickly could let an older response overwrite the newer list. Task and project lists now ignore responses that are not from the latest request.
3. **Delete confirmation** could be clicked before the dialog finished opening; its button is now enabled only when fully shown.
4. During preparation for submission, earlier screenshots with personal sample data were deleted and retaken using only the demo accounts.

## Dependency security audit
Run on 24 November 2026 with `npm audit` after upgrading `bcrypt` to 6, `multer` to 2 (Task 1 only), `mysql2` to 3.24 (also forced for the copy bundled inside `express-mysql-session`) and removing the development-only `nodemon` (replaced by Node's built-in `node --watch`): **0 vulnerabilities**. After the upgrades the automated API tests and the browser suite were run again and all passed. New advisories are published over time, so run `npm audit` again before any real deployment.

## Not tested / limitations of this report
- Tested on MariaDB 10.11, not MySQL 8 itself. Firefox, Safari and real devices were not tested.
- No load or performance testing and no penetration testing; the security checks are functional checks of the implemented controls.
- The rate limiter is raised for the automated tests, so it was checked separately by hand (row 9b).
