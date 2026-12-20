# Berdua Finance

Minimalist, mobile-first **2-user Personal Finance Tracker** built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + RLS), and Recharts. Each user's wallets, categories, and transactions are completely isolated via Row Level Security (`auth.uid() = owner_id`). There is **no public signup**.

## Features

- **Strict isolation**: Supabase RLS enforces `auth.uid() = owner_id` across all tables, plus ownership validation triggers on transactions.
- **Auto-synced balances**: PostgreSQL triggers automatically recalculate `wallets.balance` on `transactions` INSERT, UPDATE, and DELETE (including transfers).
- **Dashboard (`/`)**: Total balance, monthly income/expense (transfers excluded), 6-month Recharts cashflow bar chart, wallets grouped by type (`m-Banking`, `e-Wallet`, `Cash`), and 5 most recent transactions.
- **Wallets (`/wallets`)**: Create, edit, and delete wallets grouped by type.
- **Transactions (`/transactions`)**: Fast mobile form with `Expense`, `Income`, and `Transfer` tabs (no category on transfers), plus history list with month/type/wallet filters and edit/delete actions.
- **Categories (`/categories`)**: Create, edit, and delete income and expense categories.
- **PWA-ready**: Includes `public/manifest.json` (`theme_color: #00558E`, `background_color: #002248`), SVG icons, and mobile viewport/install metadata.

## Local Setup

1. **Create a Supabase project**
   - Go to **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
   - Disable public signup: **Authentication → Providers → Email → Disable "Enable Sign Ups"** (or **Authentication → Settings**).
   - Manually create your 2 user accounts under **Authentication → Users → Add User** (with email + password and email auto-confirmed).

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from **Supabase → Project Settings → API**.

3. **Install and run**
   ```bash
   npm install
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). Unauthenticated requests redirect to `/login`.

## Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add the environment variables from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. (No custom build settings required.)
5. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your deployed Vercel URL.

## Scripts

- `npm run dev` — Start development server
- `npm run typecheck` — Run TypeScript type checks
- `npm run lint` — Run ESLint
- `npm run build` — Production build
- `npm run start` — Start production server
