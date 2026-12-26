<div align="center">

# Spendly

### Modern Personal Finance Dashboard for Exact Tracking, Budgets & Cash Flow Clarity

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Recharts](https://img.shields.io/badge/Charts-Recharts-10B981?style=flat-square)](https://recharts.org/)
[![Tests](https://img.shields.io/badge/Tests-Vitest_%2B_Playwright-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Budget](https://img.shields.io/badge/Infra_Cost-₹0_Free_Tier-059669?style=flat-square)](https://vercel.com/)

</div>

> **Product Vision:** Track income, expenses, monthly budgets, savings goals, and spending patterns in a calm, high-precision financial workspace — with zero bank logins and zero paid subscriptions.
>
> **Core Guarantee:** *Every monetary value is stored in exact integer minor units (`BIGINT` paise/cents). Every user's data is isolated with PostgreSQL Row Level Security. Demo Mode never mixes with real user records.*

---

## 🔗 Live Project Links

- 🌐 **Live Application (Vercel):** *Deploy and replace with* `https://<your-spendly-app>.vercel.app`
- 🧪 **Frictionless Demo Mode:** Available directly on the landing page via **Explore Demo** (no account required)
- 📦 **GitHub Source Repository:** `https://github.com/panchaksharayya12/spendly` *(update if your repo name differs)*
- 🗄️ **Database Migration:** [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)

---

## 🌟 Overview — Problem & Solution

Most personal finance apps force an uncomfortable trade-off: pay monthly subscriptions, hand over sensitive bank login credentials, or live with fragile spreadsheets that break on floating-point math (`0.1 + 0.2 !== 0.3`).

**Spendly** solves this with a privacy-first, full-stack architecture built strictly on free tiers:

- **Zero Floating-Point Drift:** Monetary inputs are parsed via string arithmetic into exact integer minor units (`amount_minor BIGINT`, e.g., `₹1,28,430.50` → `12843050`).
- **No Bank Passwords Required:** Users record transactions manually or import bank CSV statements through a validated preview pipeline with interactive header mapping and duplicate detection.
- **Honest Analytics:** Period-over-period percentages are only shown when prior-period data actually exists; otherwise Spendly explicitly displays *"No prior period data"* instead of misleading `100%` or `NaN` badges.
- **Clean Goal Isolation:** Savings goal contributions live in their own table (`savings_contributions`) so setting money aside for an Emergency Fund or Laptop never distorts monthly expense totals.
- **Instant Reviewer Experience:** A dedicated **Demo Mode** seeds 6 months of realistic Indian personal finance data in isolated `localStorage`, letting interviewers and recruiters explore every chart and workflow in seconds.

---

## 📸 Product Showcase

### Dashboard Overview — Dark & Light Modes

![Spendly Dashboard Dark Mode](docs/screenshots/dashboard-dark.png)

<details>
<summary><b>View Light Mode & Mobile Responsive Screenshots</b></summary>

<br />

![Spendly Dashboard Light Mode](docs/screenshots/dashboard-light.png)

<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Spendly Mobile Dashboard" width="320" />
</p>

</details>

### Feature Modules

| Transactions Ledger & Filters | Monthly Budget Planner |
| :---: | :---: |
| ![Transactions Page](docs/screenshots/transactions.png) | ![Budgets Page](docs/screenshots/budgets.png) |

| Savings Goals & Contributions | Analytics & Data-Backed Insights |
| :---: | :---: |
| ![Savings Goals Page](docs/screenshots/goals.png) | ![Analytics Page](docs/screenshots/analytics.png) |

---

## ✨ Core Features

| Module | Capabilities |
| --- | --- |
| **Dashboard Overview** | Total Balance hero card with privacy hide toggle & 6-month balance sparkline, Income, Expenses, Net Savings ratio bar, Weekly/Monthly/Yearly Cash Flow chart, Category Spending Donut, Recent Transactions table, and Savings Goals preview |
| **Transaction Management** | Full CRUD modal with Zod validation, live search (description, category, notes), filters (type, category, date range), sorting (date, amount), pagination, and delete confirmation |
| **Smart CSV Import / Export** | Downloadable sample CSV template, flexible header auto-detection & manual column mapping, multi-format date parsing (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD MMM YYYY`), inline invalid-row blocking, existing + in-file duplicate detection (`import_hash`), summary stats, and formula-injection-safe CSV export |
| **Budget Planner** | Monthly category limits, month navigator, automatic usage calculation against matching `expense` transactions, and status badges: **Normal** (`< 80%`), **Approaching Limit** (`80%–100%`), and **Over Budget** (`> 100%`) |
| **Savings Goals** | Target amounts, optional target dates, color accents, completion toggle, expandable contribution ledger, and transparent isolation from cash flow |
| **Analytics & Insights** | Income vs. expenses trends, savings rate area chart, highest spending categories horizontal bar, and strictly data-grounded insights |
| **Monthly & Custom Reports** | Select any month or custom date range, view category breakdowns & full ledger, export CSV, or print clean PDFs (`@media print`) |
| **Auth, Themes & Settings** | Supabase Auth (Sign up, Sign in, Sign out, Password Reset, safe `/auth/callback` redirect), persistent sessions, `INR`/`USD`/`EUR`/`GBP` display preferences, and Dark / Light / System themes with reduced-motion support |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
  User[Browser Client] --> UI[Next.js 15 App Router UI]
  UI --> Ctx[FinanceProvider Context]
  Ctx -->|Demo Mode| Local[(Isolated localStorage Store)]
  Ctx -->|Authenticated Mode| Svc[finance-service.ts]
  Svc --> Supa[Supabase SSR / Browser Client]
  Supa --> Auth[Supabase Auth]
  Supa --> DB[(PostgreSQL + RLS Policies)]
  UI --> Pure[Pure Shared Modules\ncurrency.ts · calculations.ts · csv.ts · validation.ts]
```

**Engineering Highlights:**
- **Single Source of Truth:** All financial formulas reside in [`src/lib/calculations.ts`](src/lib/calculations.ts) and [`src/lib/currency.ts`](src/lib/currency.ts) — zero duplicated math across pages.
- **Exact Minor Units:** String-parsed `BIGINT` arithmetic prevents rounding errors across Indian (`₹1,28,430.50`) and international formatting.
- **Strict Tenant Isolation:** Every table enforces PostgreSQL Row Level Security scoped to `auth.uid()`.

---

## 🗄️ Database Schema

Schema migration: [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)

| Table | Purpose | Key Constraints & Security |
| --- | --- | --- |
| `profiles` | Display name, currency preference, theme mode | PK → `auth.users(id)`, auto-created on signup via trigger |
| `categories` | 17 seeded system categories + optional custom rows | System rows read-only; user rows owner-scoped |
| `transactions` | Income & expense ledger | `amount_minor BIGINT > 0`, indexed on `(user_id, transaction_date)` and `import_hash` |
| `budgets` | Monthly category spending limits | `UNIQUE (user_id, category, month)`, `limit_minor > 0` |
| `savings_goals` | Goal targets, dates & completion flag | `target_amount_minor > 0`, owner-only RLS |
| `savings_contributions` | Dedicated goal deposits | FK → `savings_goals`, RLS verifies both `user_id` and goal ownership |

---

## 📐 Calculation Rules

1. **Total Balance** = `SUM(income.amount_minor) - SUM(expense.amount_minor)` across all recorded transactions.
2. **Period Income / Expenses** = Transactions filtered strictly inside `[startDate, endDate]`.
3. **Net Savings** = `periodIncomeMinor - periodExpenseMinor`.
4. **Savings Rate** = `((income - expenses) / income) * 100` (returns `null` if income is zero).
5. **Period Comparisons** = Percentage change computed only when the previous period has records and is non-zero; otherwise displays `"No prior period data"`.
6. **Budget Usage** = Matching `expense` transactions in the same `category` (case-insensitive) and `YYYY-MM` month.
7. **Savings Goals** = Sum of `savings_contributions` per `goal_id`, kept separate from ordinary income/expense totals.
8. **Currency Display** = Defaults to `INR` (`en-IN` grouping). Changing the display currency updates only formatting/symbol without fabricating live FX rates.

---

## 🛠️ Tech Stack (₹0 Budget)

| Layer | Technology | Cost Tier |
| --- | --- | --- |
| **Frontend & Routing** | Next.js 15 (App Router), React 19, TypeScript | Open Source |
| **Styling & Icons** | Tailwind CSS v4, Lucide React | Open Source |
| **Data Visualization** | Recharts | Open Source |
| **Validation & CSV** | Zod, PapaParse | Open Source |
| **Backend & Database** | Supabase PostgreSQL + Supabase Auth (RLS) | Free Tier |
| **Testing** | Vitest (unit), Playwright (end-to-end) | Open Source |
| **Deployment** | GitHub + Vercel Hobby | Free Tier |

---

## 🚀 Local Setup

```bash
git clone https://github.com/panchaksharayya12/spendly.git
cd spendly
npm install
cp .env.example .env.local
```

Add your Supabase credentials to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Security Note:** Never commit `.env.local`. Only `.env.example` (placeholders) is tracked by Git.

---

## 🗄️ Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Navigate to **SQL Editor → New Query**.
3. Paste and run [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql).
4. In **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` *(or your Vercel URL in production)*
   - **Redirect URLs:**
     - `http://localhost:3000/auth/callback`
     - `https://<your-spendly-app>.vercel.app/auth/callback`

---

## 📄 CSV Import Format

```csv
date,description,type,category,amount,notes
2026-12-01,Monthly Salary,income,Salary,85000.00,December payroll
2026-12-03,Apartment Rent,expense,Rent,22000.00,Monthly flat rent
2026-12-05,Fresh Supermarket,expense,Food,3450.50,Weekly groceries
```

- Alternate column names (e.g., `Txn Date`, `Merchant`, `Dr/Cr`, `Amt`) can be mapped interactively in the preview modal.
- Supports `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, and `DD MMM YYYY`.
- Invalid rows are blocked from import with inline error reasons.
- Potential duplicates are flagged via deterministic FNV-1a hashing on `(date, normalized description, type, amount_minor)`.

---

## ✅ Testing & Verification

```bash
npm run typecheck   # TypeScript strict check (0 errors)
npm test            # Vitest unit suite (20/20 passing)
npm run lint        # ESLint (0 errors / warnings)
npm run build       # Production Next.js build (17/17 routes)
npm run test:e2e    # Playwright E2E journey & mobile overflow check
```

| Verification Check | Status |
| --- | --- |
| TypeScript (`tsc --noEmit`) | ✅ Passed |
| Vitest Unit Tests (`currency`, `calculations`, `budgets`, `goals`, `csv`) | ✅ 20 / 20 Passed |
| ESLint | ✅ Passed |
| Production Build (`next build`) | ✅ 17 / 17 Routes |
| Playwright E2E (Desktop + Mobile `390×844` zero horizontal overflow) | ✅ Passed |
| Supabase PostgreSQL Schema & RLS (`6` tables, `17` seeded categories) | ✅ Verified Live |

---

## ☁️ Deployment (Vercel Hobby + Supabase Free)

1. Push this repository to GitHub (verify `.env.local` is ignored via `git status`).
2. Import the repository at [vercel.com/new](https://vercel.com/new) on the **Hobby** plan.
3. Add environment variables in **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` *(your deployed `.vercel.app` URL)*
4. Deploy and copy your live URL.
5. Add `https://<your-spendly-app>.vercel.app/auth/callback` to Supabase **Authentication → URL Configuration → Redirect URLs**.

---

## ⚠️ Known Limitations & Roadmap

**Current Scope / Limitations**
- Changing currency in Settings updates display symbols and locale formatting without applying invented exchange rates.
- Demo Mode persists locally in browser `localStorage` to protect live accounts from fictional data.
- CSV duplicate detection flags identical `(date, description, type, amount_minor)` tuples for manual review rather than silently dropping them.

**Planned Enhancements**
- PDF bank statement import (no bank passwords stored).
- Recurring transaction schedules & upcoming bill reminders.
- Custom user-created categories with icon/color pickers.
- Server-side cursor pagination for very large ledgers (`10,000+` rows).
- Opt-in receipt attachments via Supabase Storage.

---

## 💼 Engineering Interview Talking Points

- **Why I built Spendly:** To turn common personal finance flaws (floating-point bugs, fake period percentages, risky bank-login prompts, opaque CSV imports) into clean, testable software on a ₹0 budget.
- **Frontend & Design System:** Next.js 15 App Router with semantic CSS variable tokens for Dark/Light modes, accessible modals/tables, and responsive Recharts visualizations.
- **Backend & Security:** Supabase PostgreSQL with 6 normalized tables, composite indexes, auto-profile creation trigger, safe internal-only `/auth/callback` redirects, and per-user RLS policies.
- **Hardest Technical Challenge & Solution:** Parsing messy real-world bank CSVs safely. Solved by building a pure module using PapaParse, flexible date parsing, string-based minor-unit conversion, interactive column mapping, deterministic import hashing, and formula-injection-safe CSV export.
- **What I Would Scale Next:** Add server-side aggregations via PostgreSQL RPC views and cursor pagination so multi-year histories stay instant even on slow connections.
