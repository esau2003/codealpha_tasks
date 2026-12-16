# Testing Report: CodeAlpha Simple E-commerce Store (Pearl Market)

**Tester:** Natumanya Esau (tests written and executed with the help of an AI coding assistant)
**Date of test run:** 22 November 2026
**Environment:** Ubuntu 24.04 (sandbox), Node.js 22.23, MariaDB 10.11 (MySQL-compatible), headless Chromium via Puppeteer
**Method:** (1) 23 automated API tests, run with `npm test`; (2) a scripted browser test of the real pages (49 checks) that also records console errors, Content-Security-Policy violations and failed requests. Both ran against a freshly seeded database.

**Re-verified 1 December 2026** after the dependency security upgrades, in a rebuilt environment: 23 of 23 API tests pass and a fresh 19-check browser smoke test passes (home, shop, search, filters, product page, guest redirects, cart, checkout, order confirmation, order history, admin dashboard, product add with image upload, order status update, customers, mobile layout) with zero console errors or CSP violations. The full 49-check browser results below are from 22 November 2026.

**Result summary:** API tests 23 passed, 0 failed. Browser checks 49 passed, 0 failed. Browser console errors, CSP violations and failed requests: none.

Test type key: **API** = automated test in `tests/api.test.js`; **UI** = browser test of the rendered page.

## A. Authentication and security
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 1 | Registration | Submit valid name, email, password | Account created (201), user logged in | As expected | API, UI | Pass |
| 2 | Password hashing | Register, read `users.password_hash` | bcrypt hash stored, never the plain password | Hash starts with `$2b$10$`, length 60 | API | Pass |
| 3 | Registration validation | Submit short name, bad email, weak password | 400 with a message per field | Field errors shown; weak password rejected inline in the browser | API, UI | Pass |
| 4 | Password confirmation | Enter two different passwords | Form blocked with a message | "Passwords do not match" shown | UI | Pass |
| 5 | Duplicate email | Register the same email twice (different letter case) | 409 conflict | As expected | API | Pass |
| 6 | Login / session / logout | Login, call `/auth/me`, logout, call `/auth/me` | User returned after login, `null` after logout | As expected | API, UI | Pass |
| 7 | Invalid login | Wrong password; unknown email | 401, identical message for both | Same message returned | API, UI | Pass |
| 8 | CSRF protection | POST without `X-CSRF-Token` | 403 | 403 | API | Pass |
| 9 | Rate limiting | 11 login attempts in a row (manual check during development, limit raised for automated tests) | 429 after the limit | 429 returned from the 4th attempt when 7 earlier attempts had already counted (limit 10) | Manual (curl) | Pass |
| 10 | Admin authorization | Call admin endpoints as guest and as customer | 401 for guest, 403 for customer | As expected | API | Pass |
| 11 | Admin page guard | Open `/admin/index.html` as guest and as customer | Redirect to login | Redirected to `/login.html?admin=1` | UI | Pass |
| 12 | Upload restrictions | Upload valid PNG; a fake PNG (not an image); a `.txt`; no CSRF token | Valid accepted; others rejected | Valid accepted; others rejected (400/403) | Manual (curl) | Pass |

## B. Products and browsing
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 13 | Product listing and pagination | Open Shop; request page 2 | 12 cards on page 1; pagination controls; page 2 returns the next items | As expected | API, UI | Pass |
| 14 | Search | Search "coffee"; search "zzzz" | 1 result; empty state with a Clear filters button | As expected | API, UI | Pass |
| 15 | Category filter | Select Uganda Made | Only that category's 4 products | As expected | API, UI | Pass |
| 16 | Price sorting | Sort price low-high and high-low | Prices ordered correctly | As expected | API, UI | Pass |
| 17 | Product details | Open a product | Name, price, stock, description, related products | As expected | API, UI | Pass |
| 18 | Out-of-stock / unknown product | Open the out-of-stock belt; open id 9999 | Disabled button; "not found" state | As expected | UI | Pass |
| 19 | Home page | Open home | Featured (4), categories (4), new arrivals (4) loaded from the database | As expected | UI | Pass |

## C. Cart and checkout
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 20 | Cart requires login | Guest clicks Add to cart; opens cart | Redirect to login with return path; login prompt on cart | As expected | API, UI | Pass |
| 21 | Add / merge / update / remove | Add product, add again, change quantity, remove | Quantities merge; totals recalculated | Subtotal and total correct (64,000 + 10,000 shipping = 74,000 in the UI run) | API, UI | Pass |
| 22 | Quantity validation | Quantity 0, 1.5, more than stock, unknown product | 400 / 409 / 404 | As expected | API | Pass |
| 23 | Cart ownership | Customer B edits customer A's cart line | 404 | 404 | API | Pass |
| 24 | Checkout validation | Invalid phone and address | Inline field errors | As expected | API, UI | Pass |
| 25 | Successful checkout | Place an order | Order created (pending), items saved with price snapshot, stock reduced, cart cleared, confirmation page | As expected | API, UI | Pass |
| 26 | Price snapshot | Edit product price/name after ordering | Old order unchanged | Unchanged | API | Pass |
| 27 | Empty cart checkout | Checkout with no items | 400 | 400 | API | Pass |
| 28 | Insufficient stock | Stock drops after item was added to cart, then checkout | 409; no order created; stock unchanged; cart kept | As expected | API | Pass |
| 29 | Concurrent purchase | Two customers order the last unit at the same time | Exactly one succeeds | One 201 and one 409; stock 0 | API | Pass |

## D. Orders and administration
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 30 | Order history and privacy | View own orders; another user opens that order | Own order visible; other user gets 404 | As expected | API, UI | Pass |
| 31 | Profile update | Change phone in account page | Success message; saved | As expected | UI | Pass |
| 32 | Dashboard | Open admin dashboard | 4 stat cards and recent orders from the database | As expected | API, UI | Pass |
| 33 | Product add with image | Add product and upload PNG | Saved; shown in the store with `/uploads/` image | As expected | UI | Pass |
| 34 | Product edit and delete | Edit stock; delete via confirm dialog | Updated; removed | As expected | API, UI | Pass |
| 35 | Product validation | Negative price, fractional stock, empty description | 400 with field messages | As expected | API | Pass |
| 36 | Category management | Add category (duplicate name rejected) | Created; duplicate gives 409 | As expected | UI, manual | Pass |
| 37 | Order management | Filter by status; open order; update status | Filter works; status updates | As expected | API, UI | Pass |
| 38 | Status rules | Skip ahead (pending to delivered); change a final order | 409 | 409 | API | Pass |
| 39 | Cancel restocks | Cancel a processing order | Status cancelled; stock returned | Stock restored | API | Pass |
| 40 | Customer management | Search customers; open a customer | List and order history shown | As expected | API, UI | Pass |
| 41 | Database connectivity | `GET /api/health`; start app with wrong DB password | `connected`; clear error message and exit | As expected | API, manual | Pass |

## E. Responsive layout
| # | Feature | Procedure | Expected | Actual | Type | Status |
|---|---|---|---|---|---|---|
| 42 | Mobile layout | Open Shop at 390 px width | No horizontal scrolling; filters stack; menu collapses | No overflow detected; screenshot reviewed | UI | Pass |

## Defects found during testing (all fixed)
1. Logout buttons had a duplicated `class` attribute, so logout did nothing. Found by the browser test; fixed.
2. The delete confirmation button could be clicked before the dialog finished opening, which Bootstrap ignores. The button is now enabled only after the dialog is fully shown.
3. Links on admin pages used the default blue instead of the brand colour. Fixed in the stylesheet.
4. During preparation for submission, earlier screenshots contained personal sample data. They were deleted and retaken using only the demo accounts.

## Dependency security audit
Run on 24 November 2026 with `npm audit` after upgrading `bcrypt` to 6, `multer` to 2 (Task 1 only), `mysql2` to 3.24 (also forced for the copy bundled inside `express-mysql-session`) and removing the development-only `nodemon` (replaced by Node's built-in `node --watch`): **0 vulnerabilities**. After the upgrades the automated API tests and the browser suite were run again and all passed. New advisories are published over time, so run `npm audit` again before any real deployment.

## Not tested / limitations of this report
- Tested on MariaDB 10.11, not MySQL 8 itself. Firefox, Safari and real mobile devices were not tested.
- No load or performance testing.
- No penetration testing; the security checks above are functional checks of the implemented controls.
- Row 9 (rate limiting), 12 (uploads) and parts of 36 and 41 were checked manually with curl during development rather than in the automated suite.
