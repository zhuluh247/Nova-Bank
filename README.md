# Nova Bank

**Banking at light speed.** A U.S. digital banking MVP — full-stack Next.js 16 app with
PostgreSQL (Prisma), marketing landing page, customer banking dashboard and a complete
admin operations console.

> **Demo product.** Nova Bank is not a chartered bank; all balances, cards and
> transfers are simulated. FDIC / Equal Housing marks are illustrative only.

---

## Features

### Public site
- Full marketing landing page (hero with animated phone mockup, features, rates, security, FAQ, CTA, FDIC/EHL footer)
- Separate **`/login`** and **`/register`** pages (shareable URLs) with split-screen brand panel
- Simulated **two-step verification** — every sign-in asks for a 6-digit code (**demo OTP: `245424`**)
- Public **`/support`** page — 24/7 contact cards, FAQ, ticket form (writes to the database)

### Customer dashboard (`/dashboard`)
- Overview: animated total balance, month income/spend deltas, checking + savings cards, direct-deposit details (routing + account), 6-month income-vs-spend chart, recent activity
- **Checking + Savings** accounts per user (auto-created at sign-up)
- Transactions: filters (account / type / category / search), running balances, pagination
- **P2P transfers** (Zelle-style): recipient lookup by email, memos, instant posting, receipts, notification to both parties
- **Wire transfers** (`/dashboard/wire`): domestic wires to any U.S. account — gated behind a password + OTP re-verification (15-minute window), posts a WIRE ledger entry, issues a receipt and notification
- **Insights**: monthly income/spending bars, spending-by-category donut, savings rate, top merchants
- **Statements**: monthly statement per account with opening/closing balances + print/save-as-PDF
- **Cards**: virtual Visa cards with reveal details, copy number, instant freeze/unfreeze
- **Loans**: apply ($1k–$50k, 12–48 mo), live status, approved rate & monthly payment
- Profile: edit personal info, change password, KYC status, theme preference
- Notification bell with unread badge; **light/dark theme** toggle (light default)

### Admin operations console (`/admin`)
- KPIs: customers, deposits held, 30-day transaction count, pending loans, open tickets
- **Users**: search, KYC verify/reject, freeze/unfreeze accounts, promote/demote admins
- **Money ops**: post **credit or debit** to any account (memo'd, categorized, notifies the customer), adjust balances
- **Card ops**: issue virtual Visa cards (Luhn-valid demo numbers, expiry, CVV, daily limit), freeze/unfreeze any card
- **Global ledger**: every transaction, filters + **CSV export**, manual transaction posting
- **Loans**: approve (set APR → auto monthly payment + instant disbursement to checking) or decline
- **Support inbox**: resolve/reopen tickets

---

## Tech stack

| Layer      | Choice |
|------------|--------|
| Framework  | Next.js 16 (App Router, React 19, TypeScript strict) |
| Styling    | Tailwind CSS v4 + CSS-variable design tokens, light/dark themes |
| Database   | PostgreSQL via **Prisma 7** (driver adapter `@prisma/adapter-pg`) |
| Auth       | Credentials (bcrypt) + JWT session cookies (`jose`) + simulated OTP |
| Charts     | Recharts |
| Icons      | lucide-react |
| Money      | Integer **cents** end-to-end (no floats), atomic `$transaction` ledger |

## Accounts

Seeded automatically (idempotent) by `npm run db:seed` — legacy seed users are removed and
the customer below is created with a full ledger if missing:

| Role      | Email                  | Password      |
|-----------|------------------------|---------------|
| Admin     | `admin@novabank.com`   | `Admin@2024!` |
| Customer  | `hillgina74@gmail.com` | `Donald@123`  |

Customer **Donald Beckham** (phone +1 216 262-4001) holds $450,000.00 in checking and
$700,000.00 in savings with ~6 months of history — payroll, consulting and wire income,
mortgage, lease, utilities, insurance, card payments, bills, groceries, dining, travel,
ATM withdrawals and transfers to savings. Sign-in OTP is always **`245424`**.

---

## Run locally

Requires Node 20.9+ and any PostgreSQL instance.

```bash
# 1. install
npm install

# 2. configure
cp .env.example .env
#   set DATABASE_URL to your Postgres, set JWT_SECRET to a long random string

# 3. create schema + demo data
npm run db:push
npm run db:seed

# 4. dev server on http://localhost:3000
npm run dev
```

Useful scripts:

```bash
npm run db:reset    # drop + recreate schema, re-seed demo data
npm run db:studio   # Prisma Studio GUI
npm run build       # production build
npm run start       # serve production build
npm run typecheck   # strict TS check
```

---

## Deploy to Render (GitHub → Render)

1. **Push this folder to a GitHub repo** (`.gitignore` already excludes `node_modules`,
   `.next`, `.env`, generated Prisma client and local DB files).

2. **Option A — Blueprint (one click):** In Render, *New → Blueprint*, point it at your
   repo. `render.yaml` provisions a free PostgreSQL database and a Node web service with
   the right build/start commands and environment wiring.

3. **Option B — Manual:**
   - *New → PostgreSQL* (free tier works; note the **Internal Database URL**).
   - *New → Web Service* from your repo:
     - **Runtime:** Node
     - **Build:** `npm ci && npx prisma generate && npm run build`
     - **Post Deploy Command:** `npx prisma db push && npm run db:seed`
     - **Start:** `npm run start`
     - **Health check path:** `/api/health`
     - **Env vars:**
       - `DATABASE_URL` = the Internal Database URL (sync from the database or paste)
       - `JWT_SECRET` = long random string (Render can auto-generate)
       - `OTP_DEMO_CODE` = `245424`
       - `NEXT_PUBLIC_OTP_DEMO_CODE` = `245424`
       - `NODE_VERSION` = `22`

Do **not** set `NODE_ENV` manually — Render already sets it (`production`) for the
running process, and setting it yourself makes `npm ci` skip devDependencies
(`prisma`, `tsx`, `tailwind`), which breaks the build and post-deploy commands.

The schema push and seed run as a **post-deploy command** (after the build, before
the new instance serves traffic). Both are **idempotent** — safe on every deploy.
Free-tier Postgres databases expire after 30 days on Render; upgrade the database
plan (or attach a disk) to keep data long-term.

> Production HTTPS: session cookies switch to `secure` automatically when
> `NODE_ENV=production`, which Render sets for you.

## Project structure

```
src/
  app/
    page.tsx                  # landing
    login/ register/ verify/  # auth (separate shareable URLs)
    support/                  # public support + tickets
    dashboard/                # customer app (8 pages)
    admin/                    # operations console (7 pages)
    api/                      # auth, transfers, cards, loans, notifications, admin ops
  components/                 # design system + feature components
  lib/                        # prisma, session/OTP, ledger engine, money, constants
prisma/
  schema.prisma               # 9 models, all money = Int cents
  seed.ts                     # idempotent demo data (5 months of ledger history)
render.yaml                   # Render Blueprint (web service + PostgreSQL)
```

## Roadmap ideas (what "MVP → real" would add)

Real KYC (Persona/Onfido), card processor integration (Stripe Issuing / Lithic),
ACH rails, email/SMS delivery for OTP, rate limiting, audit log, image statements (PDF),
multi-factor via authenticator apps, and terms/privacy pages.
