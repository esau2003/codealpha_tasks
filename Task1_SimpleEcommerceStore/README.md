# CodeAlpha_SimpleEcommerceStore

**Pearl Market**: a lightweight, full-stack e-commerce web application built for the **CodeAlpha Full Stack Development Internship, Task 1 (Simple E-commerce Store)**.

Customers can browse, search and filter products, register, fill a cart, check out (demo cash-on-delivery) and track their orders. Administrators get a protected dashboard to manage products, categories, inventory, orders and customers. All prices are in **Ugandan Shillings (UGX)**.

---

## Table of contents
1. [Problem statement, objectives, requirements, user guide](#problem-statement)
1. [Features](#features)
2. [Technology stack](#technology-stack)
3. [Project structure and architecture](#project-structure-and-architecture)
4. [Setup](#setup) (database, environment, run)
5. [Demo accounts](#demo-accounts)
6. [API overview](#api-overview)
7. [Testing](#testing)
8. [Requirements checklist](#requirements-checklist)
9. [How the main parts work (for your technical review)](#how-the-main-parts-work)
10. [Screenshots](#screenshots)
11. [Known limitations](#known-limitations) and [Future improvements](#future-improvements)
12. [Publishing to GitHub](#publishing-to-github)

---

**Repository:** https://github.com/esau2003/codealpha_tasks
**Author:** Natumanya Esau, Full Stack Development Intern, CodeAlpha (20 November 2026 to 20 December 2026)
**Testing report:** [`testing_report.md`](testing_report.md)

## Problem statement
Small and medium retailers often lack a simple, low-cost online store where customers can browse products, place orders and track them, and where the owner can manage stock and orders in one place. Handling orders manually through calls and messages makes it easy to oversell stock, lose orders or misquote prices.

## Objectives
- Build a complete full-stack e-commerce application that satisfies CodeAlpha Task 1 (Simple E-commerce Store).
- Provide a customer experience covering browsing, search, cart, checkout and order tracking.
- Provide an administrator dashboard for products, categories, inventory, orders and customers.
- Store data in a normalised MySQL database with referential integrity, and keep stock and orders consistent using transactions.
- Apply core web security practices (hashed passwords, validated input, parameterized SQL, CSRF protection, role-based access).
- Keep the codebase lightweight, readable and well documented.

## System requirements
| Item | Requirement |
|---|---|
| Node.js | 18 or newer (developed and tested on 22) |
| Database | MySQL 8 or MariaDB 10.4+ |
| Browser | Any modern browser (tested in Chromium) |
| Disk / RAM | About 150 MB for dependencies; 512 MB RAM is enough |
| OS | Windows, macOS or Linux |
| Network | Internet only for `npm install`; the app itself needs none (Bootstrap is served locally) |

## User instructions
**Customer**
1. Open http://localhost:3000 and browse or search the shop (no login needed).
2. Open a product, choose a quantity and select **Add to cart**. You will be asked to log in or register.
3. Open the cart to change quantities or remove items, then select **Proceed to checkout**.
4. Enter delivery details and select **Place order** (demo cash on delivery, no payment is taken).
5. Track orders under **My account -> Order history**. Open any order for its details and status.

**Administrator**
1. Log in with the admin account and you are taken to the dashboard.
2. **Products**: add, edit (including stock and availability), upload an image, or delete.
3. **Categories**: add, rename or delete categories.
4. **Orders**: filter by status, open an order and move it forward (pending, processing, shipped, delivered) or cancel it before shipping. Cancelling returns the items to stock.
5. **Customers**: search customers and open their order history.

## Features

**Customer storefront**
- Home page with hero, featured products, category tiles, new arrivals and a promotional section
- Products page with responsive cards, availability badges, search, category filter, price/name sorting and pagination
- Product details with quantity selector, stock level and related products
- Shopping cart saved per user in MySQL (add, change quantity, remove, totals)
- Checkout with delivery details, order summary, shipping fee and confirmation page
- Registration, login, logout, profile editing, order history and order details with status
- Guests can browse freely; login is required for the cart and checkout

**Administrator dashboard** (`/admin/index.html`)
- Overview: total products, customers, orders, sales (excluding cancelled orders), recent orders, low-stock warning
- Products: add, edit, delete, upload image, set stock, set availability, mark featured
- Categories: add, edit, delete
- Orders: list, filter by status, view details, update status (cancelling returns items to stock)
- Customers: search, view details and order history

**Quality**: loading skeletons, empty states, error states with retry, success toasts, inline field validation, responsive layout (mobile, tablet, desktop), keyboard-accessible controls.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (ES modules), Bootstrap 5.3, Bootstrap Icons (served locally, no CDN) |
| Backend | Node.js, Express 4 |
| Database | MySQL (also works with MariaDB), `mysql2` with a connection pool |
| Security | `bcrypt`, `express-session` (MySQL session store), `helmet` (CSP), `express-rate-limit`, `multer` |
| Config | `dotenv` |
| Tools | VS Code, Git/GitHub, Postman |

No React, Angular, Vue or MongoDB. 11 runtime dependencies in total.

## Project structure and architecture

```
CodeAlpha_SimpleEcommerceStore/
├── config/db.js            MySQL connection pool (one shared pool)
├── controllers/            Request handling and business rules (auth, products, categories, cart, orders, admin)
├── middleware/             auth.js (requireLogin/requireAdmin), csrf.js, upload.js, errors.js
├── models/                 SQL queries (user, product, category, cart, order)
├── routes/                 URL -> controller mapping, one file per resource
├── utils/                  validate.js (input validation), money.js (UGX + shipping fee)
├── public/                 Frontend served as static files
│   ├── *.html, admin/*.html
│   ├── css/style.css       Design system (colours, spacing, components)
│   ├── js/                 api.js, ui.js, layout.js + one script per page
│   ├── images/products/    Product images (SVG illustrations)
│   └── uploads/            Admin-uploaded images
├── database/               schema.sql, seed.sql, setup.js
├── tests/api.test.js       Automated API tests (node:test)
├── docs/screenshots/
├── server.js               App setup: security headers, sessions, CSRF, routes, error handler
├── .env.example  .gitignore  package.json  README.md
```

**Request flow:** browser page -> `fetch('/api/...')` -> Express route -> middleware (session, CSRF, role check) -> controller (validate, apply rules) -> model (parameterized SQL) -> MySQL -> JSON response -> page script renders the result.

The server is a plain REST API; pages are static HTML enhanced with small JavaScript modules. There is no template engine and no build step.

## Setup

### Prerequisites
- [Node.js](https://nodejs.org) 18 or newer (LTS recommended)
- MySQL 8 or MariaDB 10.4+ (XAMPP, MySQL Server, or Docker all work)
- Git

### 1. Get the code
```bash
git clone https://github.com/esau2003/codealpha_tasks.git
cd CodeAlpha_SimpleEcommerceStore
npm install
```

### 2. Create the database

**Option A: phpMyAdmin (XAMPP/WAMP)**
1. Start Apache and MySQL in XAMPP and open `http://localhost/phpmyadmin`.
2. Click **Import**, choose `database/schema.sql`, click **Go**. This creates the `codealpha_store` database and all tables.
3. Click **Import** again, choose `database/seed.sql`, click **Go**. This adds the demo users, categories and products.

**Option B: MySQL command line**
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

**Option C: one command** (after step 3 below)
```bash
npm run db:setup
```

> `schema.sql` **drops and recreates** `codealpha_store`. Do not run it on a database containing data you want to keep.

### 3. Configure environment variables
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `.env`:
```
DB_USER=root
DB_PASSWORD=          # XAMPP default is empty; otherwise your MySQL password
SESSION_SECRET=       # paste the output of the command below
```
Generate a secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
`.env` is git-ignored, so your credentials are never pushed.

### 4. Run
```bash
npm start            # or: npm run dev   (auto-restarts on changes)
```
Open **http://localhost:3000**. If the app cannot reach MySQL it prints a clear message and exits.

Health check: `http://localhost:3000/api/health` returns `{"status":"ok","database":"connected",...}`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@shop.test` | `Admin@12345` |
| Customer | `customer@shop.test` | `Customer@12345` |

Admins are redirected to the dashboard after login. These are **demo credentials only**. Change them before any real deployment. New sign-ups are always created as `customer`.

> Login and registration are rate-limited to 10 attempts per 15 minutes per IP. If you hit the limit while demoing, restart the server or set `AUTH_RATE_LIMIT=100` in `.env`.

## API overview

All endpoints are under `/api`. Write requests (POST/PUT/DELETE) must send an `X-CSRF-Token` header (get it from `GET /api/csrf-token`); the bundled frontend does this automatically. Errors return `{ "error": "message", "details": { "field": "message" } }`.

| Area | Endpoint | Access |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile` | public / logged in |
| Products | `GET /products` (`search`, `category`, `sort`, `page`, `limit`, `featured`), `GET /products/:id` | public |
| | `POST /products`, `PUT /products/:id`, `DELETE /products/:id`, `POST /products/:id/image` | admin |
| Categories | `GET /categories` | public |
| | `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` | admin |
| Cart | `GET /cart`, `POST /cart/items`, `PUT /cart/items/:id`, `DELETE /cart/items/:id` | logged in |
| Orders | `POST /orders` (checkout), `GET /orders`, `GET /orders/:id` | logged in (own orders only) |
| Admin | `GET /admin/dashboard`, `GET /admin/orders` (`status`, `page`), `GET /admin/orders/:id`, `PUT /admin/orders/:id/status`, `GET /admin/customers`, `GET /admin/customers/:id` | admin |
| Other | `GET /csrf-token`, `GET /health` | public |

Notes: `GET /auth/me` returns `{"user": null}` (HTTP 200) for guests so page loads do not log errors. The admin product table uses `GET /products?includeHidden=1` (admin only) instead of a separate `/admin/products` route.

**Postman:** call `GET /api/csrf-token` first, then add the header `X-CSRF-Token: <token>` to write requests. Postman keeps the session cookie automatically.

## Testing

```bash
npm test
```
Runs 23 automated API tests (needs MySQL running with the schema and seed loaded). They create their own temporary users and products and clean up afterwards. They cover:

registration, password hashing, duplicate email, invalid login, CSRF rejection, login/logout, product listing/search/filter/sort/pagination, admin authorization (guest 401, customer 403), product CRUD and validation, cart operations and ownership, quantity validation, checkout, price snapshots, stock reduction, insufficient stock with rollback, concurrent purchase of the last item, order privacy, order status flow, cancel-restocks, dashboard and customer endpoints, and database connectivity.

**What was verified during development** (run against MariaDB 10.11 and headless Chromium):
- 23/23 automated API tests pass.
- 49/49 scripted browser checks pass, covering the customer flow (browse, search, filter, register, cart, checkout, history, profile), the admin flow (login, product add/edit/delete with image upload, categories, order status, customers), access control, and a mobile layout overflow check. The browser reported zero console errors and zero Content-Security-Policy violations.
- Not tested: MySQL 8 specifically (the SQL is standard and should behave identically), Safari/Firefox, and real devices. Please click through the app once on your own machine before your demo.

## Requirements checklist

All 20 items were implemented and verified by the tests above.

| # | Requirement | Where | Verified |
|---|---|---|---|
| 1 | Home: hero, featured, categories, new arrivals, promo, footer | `index.html`, `home.js` | Browser |
| 2 | Products: cards, search, category filter, price sort, pagination, availability | `products.html`, `GET /products` | API + browser |
| 3 | Product details, quantity selector, related products | `product.html` | API + browser |
| 4 | Cart: view, update, remove, totals | `cart.html`, `/cart/*` | API + browser |
| 5 | Checkout, shipping, confirmation | `checkout.html`, `POST /orders` | API + browser |
| 6 | Register, login, logout, password rules | `/auth/*` | API + browser |
| 7 | Account: profile, order history, order details | `account.html`, `order.html` | API + browser |
| 8 | Admin dashboard stats and recent orders | `admin/index.html` | API + browser |
| 9 | Admin products: CRUD, image upload, stock, availability | `admin/products.html` | API + browser |
| 10 | Admin categories CRUD | `admin/categories.html` | API + browser |
| 11 | Admin orders: list, detail, status, filter | `admin/orders.html` | API + browser |
| 12 | Admin customers: list, detail, order history | `admin/customers.html` | API + browser |
| 13 | Server-enforced role-based access | `middleware/auth.js` | API + browser |
| 14 | Security: bcrypt, validation, parameterized SQL, XSS, CSRF, cookies, rate limit, upload checks, `.env` | see below | API + browser |
| 15 | Transactional checkout with stock check | `controllers/orders.js` | API (incl. race test) |
| 16 | Loading, error, success and empty states | `ui.js` and page scripts | Browser |
| 17 | `schema.sql`, `seed.sql`, demo accounts, import steps | `database/` | Loaded and re-imported repeatedly |
| 18 | Tests | `tests/api.test.js` | 23 passing |
| 19 | README | this file | n/a |
| 20 | Screenshots | `docs/screenshots/`, `docs/database-evidence.txt` | Captured from the running app |

## How the main parts work

**Authentication and sessions.** `controllers/auth.js` validates input, hashes passwords with bcrypt (10 rounds) and stores only the hash. On login the session ID is regenerated (prevents session fixation) and the session stores `{id, name, email, role}`. Sessions live in a MySQL table, so logins survive restarts. The cookie is `httpOnly` (JavaScript cannot read it), `SameSite=Lax`, and `Secure` when `NODE_ENV=production`. Unknown emails and wrong passwords return the same message and take similar time, so attackers cannot discover which emails are registered.

**Authorization.** `requireLogin` and `requireAdmin` in `middleware/auth.js` run on the server for every protected route. Hiding a link in the UI is cosmetic; the API refuses the request regardless. Customers can only read their own orders and cart lines (queries are scoped by `user_id`); anything else returns 404.

**CSRF protection.** Because the session cookie is sent automatically by browsers, a malicious site could try to trigger actions. `middleware/csrf.js` requires a random per-session token in an `X-CSRF-Token` header on every POST/PUT/DELETE. A foreign site cannot read that token, so forged requests fail with 403.

**SQL injection and XSS.** Every query uses `?` placeholders (parameterized queries), so user input is never concatenated into SQL. On the frontend every dynamic value goes through `esc()` before being inserted as HTML, and a strict Content-Security-Policy (set by `helmet`) allows scripts and styles only from the site itself, so injected script would not run.

**Uploads.** `middleware/upload.js` accepts only JPG/PNG/WebP up to 2 MB, ignores the client's file name (a random name is generated), and checks the file's first bytes, so a renamed non-image is rejected.

**Cart.** One cart per user (`carts` + `cart_items`, with a UNIQUE key on cart+product). Adding an existing product merges quantities. Quantities are validated against stock, but the cart does not reserve stock; checkout is the authority.

**Checkout (the most important part).** `POST /api/orders` runs in a single database transaction:
1. Lock the product rows in the cart with `SELECT ... FOR UPDATE` (ordered by id to avoid deadlocks).
2. Verify every item is available and in stock. If not, roll back and report which items.
3. Insert the order and copy each product's **name and price into `order_items`**, so later edits to a product never change past orders.
4. Reduce stock with `UPDATE ... WHERE stock >= qty`, clear the cart, commit.

If anything fails, everything is rolled back. Because rows are locked, two customers buying the last item cannot both succeed (covered by an automated test).

**Order statuses.** `pending -> processing -> shipped -> delivered`, and `cancelled` is allowed before shipping. `delivered` and `cancelled` are final. Cancelling returns stock inside a transaction.

**Money.** UGX has no minor unit, so amounts are whole numbers stored as `DECIMAL(12,0)` and formatted with `Intl.NumberFormat`. Shipping is a flat UGX 10,000 (`utils/money.js`).

**Frontend structure.** `api.js` wraps `fetch` (CSRF header, error handling), `ui.js` holds shared helpers (escaping, formatting, toasts, product card, pagination, validation display), and `layout.js` injects the navbar/footer, loads the current user and guards admin pages. Each page has one small script.

## Screenshots
Captured from the running application using only the demo data. Full set in [`docs/screenshots/`](docs/screenshots/).

| | |
|---|---|
| **Home** ![Home](docs/screenshots/01-home.png) | **Products** ![Products](docs/screenshots/02-products.png) |
| **Product details** ![Product](docs/screenshots/03-product-detail.png) | **Login** ![Login](docs/screenshots/04-login.png) |
| **Registration validation** ![Register](docs/screenshots/05-register-validation.png) | **Cart** ![Cart](docs/screenshots/07-cart.png) |
| **Checkout** ![Checkout](docs/screenshots/08-checkout.png) | **Order confirmation** ![Confirmation](docs/screenshots/09-order-confirmation.png) |
| **Account and order history** ![Account](docs/screenshots/10-account-and-orders.png) | **Mobile products** ![Mobile](docs/screenshots/11-mobile-products.png) |
| **Admin dashboard** ![Dashboard](docs/screenshots/13-admin-dashboard.png) | **Admin products** ![Admin products](docs/screenshots/14-admin-products.png) |
| **Admin add product** ![Add product](docs/screenshots/15-admin-add-product.png) | **Admin categories** ![Categories](docs/screenshots/16-admin-categories.png) |
| **Admin orders** ![Orders](docs/screenshots/17-admin-orders.png) | **Admin order details** ![Order detail](docs/screenshots/18-admin-order-detail.png) |
| **Admin customers** ![Customers](docs/screenshots/19-admin-customers.png) | |

Database evidence (tables, row counts, hashed passwords, a checkout-created order and the resulting stock change) is in [`docs/database-evidence.txt`](docs/database-evidence.txt).

The product pictures are the project's own SVG illustrations, not photographs.

## Known limitations
- **Product images are original SVG illustrations**, not photographs. Replace them by uploading real photos from **Admin -> Products -> Edit**, or by dropping files into `public/images/products/` and updating `image_url`.
- Demo checkout only: no payment gateway, no card data, no emails or SMS.
- The cart does not reserve stock; availability is enforced at checkout.
- Single flat shipping fee; no discounts or coupons.
- No password reset or email verification.
- Admin accounts are created in the database; there is no UI to create admins (intentional, for safety).
- Login/registration limiter is per IP, which is coarse behind shared networks.
- Sessions use a MySQL store (fine for demos and small sites); use a dedicated store such as Redis at scale.

## Future improvements
Password reset by email, order email notifications, mobile-money payment integration (MTN/Airtel), stock reservation during checkout, product variants and multiple images, customer reviews, admin audit log, and automated browser tests in CI.

## Publishing to GitHub
```bash
git init
git add .
git commit -m "Initial commit: CodeAlpha Simple E-commerce Store"
git branch -M main
git remote add origin https://github.com/esau2003/codealpha_tasks.git
git push -u origin main
```
Before pushing, confirm `git status` does **not** list `.env` or `node_modules/` (both are in `.gitignore`).

---
Built for the CodeAlpha Full Stack Development Internship. Demonstration project: no real payments are processed.
