# Spendly Supabase Setup

This folder contains the SQL schema migration for Spendly.

## Applying the Migration (Supabase Free Tier)

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to **SQL Editor** in the left sidebar.
3. Click **New Query**.
4. Copy the entire contents of `migrations/0001_initial_schema.sql` and paste it into the editor.
5. Click **Run**.
6. Verify under **Table Editor** that the following tables exist with RLS enabled:
   - `profiles`
   - `categories` (pre-seeded with 17 default income/expense categories)
   - `transactions`
   - `budgets`
   - `savings_goals`
   - `savings_contributions`

## Authentication Configuration

1. Go to **Authentication -> URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` for local development (or your Vercel URL in production).
   - Add **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://<your-vercel-domain>.vercel.app/auth/callback`
2. Go to **Authentication -> Providers -> Email**:
   - Keep **Email** enabled.
   - For rapid portfolio testing you can optionally toggle **Confirm email** off in dev, or leave it on for standard production email verification.

## Security Notes

- Every table enforces Row Level Security (RLS) so each user can only access rows matching `auth.uid()`.
- System categories (`user_id IS NULL, is_system = true`) are read-only for users.
- Monetary values are stored as exact integer minor units (`BIGINT`) to eliminate floating-point rounding errors.
