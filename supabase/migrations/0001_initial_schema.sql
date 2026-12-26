-- Spendly Initial Database Schema
-- Migration: 0001_initial_schema.sql
-- Uses exact integer minor units (*_minor BIGINT) for all monetary amounts.
-- Default currency is INR (1 INR = 100 paise).

-- Ensure UUID generation is available
create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. Helper Functions
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 2. Profiles Table
-- =============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Spendly User'
    check (char_length(trim(display_name)) > 0 and char_length(display_name) <= 100),
  currency text not null default 'INR'
    check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  theme text not null default 'dark'
    check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =============================================================================
-- 3. Categories Table
-- =============================================================================

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 60),
  slug text not null check (char_length(trim(slug)) > 0 and char_length(slug) <= 60),
  type text not null check (type in ('income', 'expense', 'both')),
  color text not null default '#10B981',
  icon text not null default 'tag',
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_categories_owner_slug
  on public.categories (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);

create index if not exists idx_categories_user_id on public.categories (user_id);

alter table public.categories enable row level security;

create policy "Users can view system and own categories"
  on public.categories for select
  using (user_id is null or auth.uid() = user_id);

create policy "Users can create own categories"
  on public.categories for insert
  with check (auth.uid() = user_id and is_system = false);

create policy "Users can update own categories"
  on public.categories for update
  using (auth.uid() = user_id and is_system = false)
  with check (auth.uid() = user_id and is_system = false);

create policy "Users can delete own categories"
  on public.categories for delete
  using (auth.uid() = user_id and is_system = false);

-- Seed default system categories
insert into public.categories (user_id, name, slug, type, color, icon, is_system)
values
  (null, 'Salary', 'salary', 'income', '#10B981', 'briefcase', true),
  (null, 'Freelance', 'freelance', 'income', '#34D399', 'laptop', true),
  (null, 'Investments', 'investments', 'income', '#06B6D4', 'trending-up', true),
  (null, 'Bonus', 'bonus', 'income', '#22C55E', 'sparkles', true),
  (null, 'Rental Income', 'rental-income', 'income', '#14B8A6', 'home', true),
  (null, 'Other Income', 'other-income', 'income', '#6EE7B7', 'plus-circle', true),
  (null, 'Food', 'food', 'expense', '#10B981', 'utensils', true),
  (null, 'Rent', 'rent', 'expense', '#3B82F6', 'home', true),
  (null, 'Transport', 'transport', 'expense', '#06B6D4', 'car', true),
  (null, 'Shopping', 'shopping', 'expense', '#8B5CF6', 'shopping-bag', true),
  (null, 'Utilities', 'utilities', 'expense', '#F59E0B', 'zap', true),
  (null, 'Entertainment', 'entertainment', 'expense', '#EC4899', 'film', true),
  (null, 'Healthcare', 'healthcare', 'expense', '#EF4444', 'heart-pulse', true),
  (null, 'Education', 'education', 'expense', '#6366F1', 'graduation-cap', true),
  (null, 'Subscriptions', 'subscriptions', 'expense', '#14B8A6', 'repeat', true),
  (null, 'Travel', 'travel', 'expense', '#0EA5E9', 'plane', true),
  (null, 'Other', 'other', 'expense', '#64748B', 'tag', true)
on conflict do nothing;

-- =============================================================================
-- 4. Transactions Table
-- =============================================================================

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(trim(description)) > 0 and char_length(description) <= 200),
  amount_minor bigint not null check (amount_minor > 0),
  type text not null check (type in ('income', 'expense')),
  category text not null check (char_length(trim(category)) > 0 and char_length(category) <= 60),
  category_id uuid references public.categories(id) on delete set null,
  transaction_date date not null,
  notes text check (notes is null or char_length(notes) <= 1000),
  import_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, transaction_date desc, created_at desc);

create index if not exists idx_transactions_user_type_date
  on public.transactions (user_id, type, transaction_date desc);

create index if not exists idx_transactions_user_category
  on public.transactions (user_id, category);

create index if not exists idx_transactions_user_import_hash
  on public.transactions (user_id, import_hash)
  where import_hash is not null;

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute procedure public.set_updated_at();

alter table public.transactions enable row level security;

create policy "Users can view own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own transactions"
  on public.transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 5. Budgets Table
-- =============================================================================

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (char_length(trim(category)) > 0 and char_length(category) <= 60),
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  limit_minor bigint not null check (limit_minor > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category, month)
);

create index if not exists idx_budgets_user_month
  on public.budgets (user_id, month);

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
  before update on public.budgets
  for each row execute procedure public.set_updated_at();

alter table public.budgets enable row level security;

create policy "Users can view own budgets"
  on public.budgets for select
  using (auth.uid() = user_id);

create policy "Users can insert own budgets"
  on public.budgets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own budgets"
  on public.budgets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own budgets"
  on public.budgets for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 6. Savings Goals Table
-- =============================================================================

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 120),
  category text not null default 'General' check (char_length(trim(category)) <= 60),
  target_amount_minor bigint not null check (target_amount_minor > 0),
  target_date date,
  color text not null default '#10B981',
  is_completed boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_savings_goals_user
  on public.savings_goals (user_id, is_completed, created_at desc);

drop trigger if exists trg_savings_goals_updated_at on public.savings_goals;
create trigger trg_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute procedure public.set_updated_at();

alter table public.savings_goals enable row level security;

create policy "Users can view own savings goals"
  on public.savings_goals for select
  using (auth.uid() = user_id);

create policy "Users can insert own savings goals"
  on public.savings_goals for insert
  with check (auth.uid() = user_id);

create policy "Users can update own savings goals"
  on public.savings_goals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own savings goals"
  on public.savings_goals for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 7. Savings Contributions Table
-- =============================================================================
-- Savings contributions are tracked separately from ordinary income/expense
-- transactions so allocating money to a goal does not distort monthly cash flow
-- or spending totals unless the user explicitly records a transaction.

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount_minor bigint not null check (amount_minor > 0),
  contribution_date date not null,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_savings_contributions_goal_date
  on public.savings_contributions (goal_id, contribution_date desc);

create index if not exists idx_savings_contributions_user_date
  on public.savings_contributions (user_id, contribution_date desc);

alter table public.savings_contributions enable row level security;

create policy "Users can view own savings contributions"
  on public.savings_contributions for select
  using (auth.uid() = user_id);

create policy "Users can insert own savings contributions"
  on public.savings_contributions for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.savings_goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

create policy "Users can update own savings contributions"
  on public.savings_contributions for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.savings_goals g
      where g.id = goal_id and g.user_id = auth.uid()
    )
  );

create policy "Users can delete own savings contributions"
  on public.savings_contributions for delete
  using (auth.uid() = user_id);
