-- =============================================================================
-- Berdua Personal Finance Tracker - Supabase Schema
-- =============================================================================
-- Run this script once in Supabase Dashboard -> SQL Editor.
--
-- Auth setup (2-user isolated app, no public signup):
--   1. Authentication -> Providers -> Email -> Disable "Enable Sign Ups"
--      (or Authentication -> Settings -> Disable "Allow new users to sign up").
--   2. Authentication -> Users -> Add User -> create the 2 user accounts
--      manually with email + password (auto-confirm email).
-- =============================================================================

-- Required for gen_random_uuid()
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'wallet_type') then
    create type public.wallet_type as enum ('mbanking', 'ewallet', 'cash');
  end if;

  if not exists (select 1 from pg_type where typname = 'transaction_type') then
    create type public.transaction_type as enum ('income', 'expense', 'transfer');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  type public.wallet_type not null,
  balance numeric(15,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  type public.transaction_type not null check (type in ('income', 'expense')),
  created_at timestamptz not null default now()
);

create unique index if not exists categories_owner_name_type_idx
  on public.categories (owner_id, lower(trim(name)), type);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type public.transaction_type not null,
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  to_wallet_id uuid references public.wallets(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(15,2) not null check (amount > 0),
  note text,
  created_at timestamptz not null default now(),
  constraint transactions_transfer_fields_check check (
    (
      type = 'transfer'
      and to_wallet_id is not null
      and to_wallet_id <> wallet_id
      and category_id is null
    )
    or
    (
      type in ('income', 'expense')
      and to_wallet_id is null
    )
  )
);

-- Indexes for fast dashboard & filter queries
create index if not exists wallets_owner_id_idx
  on public.wallets (owner_id);

create index if not exists categories_owner_type_idx
  on public.categories (owner_id, type);

create index if not exists transactions_owner_created_at_idx
  on public.transactions (owner_id, created_at desc);

create index if not exists transactions_wallet_id_idx
  on public.transactions (wallet_id);

create index if not exists transactions_to_wallet_id_idx
  on public.transactions (to_wallet_id);

create index if not exists transactions_category_id_idx
  on public.transactions (category_id);

-- -----------------------------------------------------------------------------
-- 3. Row Level Security (strict per-user isolation)
-- -----------------------------------------------------------------------------
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- Wallets policies
drop policy if exists "wallets_select_own" on public.wallets;
create policy "wallets_select_own"
  on public.wallets for select
  using (auth.uid() = owner_id);

drop policy if exists "wallets_insert_own" on public.wallets;
create policy "wallets_insert_own"
  on public.wallets for insert
  with check (auth.uid() = owner_id);

drop policy if exists "wallets_update_own" on public.wallets;
create policy "wallets_update_own"
  on public.wallets for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "wallets_delete_own" on public.wallets;
create policy "wallets_delete_own"
  on public.wallets for delete
  using (auth.uid() = owner_id);

-- Categories policies
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
  on public.categories for select
  using (auth.uid() = owner_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  with check (auth.uid() = owner_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  using (auth.uid() = owner_id);

-- Transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  using (auth.uid() = owner_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  with check (auth.uid() = owner_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  using (auth.uid() = owner_id);

-- -----------------------------------------------------------------------------
-- 4. Ownership integrity trigger (prevents cross-user FK references)
-- -----------------------------------------------------------------------------
create or replace function public.validate_transaction_ownership()
returns trigger
language plpgsql
as $$
declare
  v_category_type public.transaction_type;
begin
  if not exists (
    select 1
      from public.wallets
     where id = new.wallet_id
       and owner_id = new.owner_id
  ) then
    raise exception 'Source wallet not found or not owned by current user';
  end if;

  if new.type = 'transfer' then
    if new.to_wallet_id is null or new.to_wallet_id = new.wallet_id then
      raise exception 'Transfer requires a different destination wallet';
    end if;

    if not exists (
      select 1
        from public.wallets
       where id = new.to_wallet_id
         and owner_id = new.owner_id
    ) then
      raise exception 'Destination wallet not found or not owned by current user';
    end if;

    new.category_id := null;
  else
    new.to_wallet_id := null;

    if new.category_id is not null then
      select type
        into v_category_type
        from public.categories
       where id = new.category_id
         and owner_id = new.owner_id;

      if v_category_type is null then
        raise exception 'Category not found or not owned by current user';
      end if;

      if v_category_type <> new.type then
        raise exception 'Category type (%) does not match transaction type (%)',
          v_category_type, new.type;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_transaction_ownership on public.transactions;
create trigger trg_validate_transaction_ownership
  before insert or update on public.transactions
  for each row
  execute function public.validate_transaction_ownership();

-- -----------------------------------------------------------------------------
-- 5. Auto-recalculate wallets.balance on transactions INSERT / UPDATE / DELETE
-- -----------------------------------------------------------------------------
create or replace function public.apply_wallet_delta(
  p_wallet_id uuid,
  p_owner_id uuid,
  p_delta numeric(15,2)
)
returns void
language plpgsql
as $$
begin
  update public.wallets
     set balance = balance + p_delta
   where id = p_wallet_id
     and owner_id = p_owner_id;
end;
$$;

create or replace function public.handle_transaction_balance()
returns trigger
language plpgsql
as $$
begin
  -- Reverse OLD transaction effect on UPDATE or DELETE
  if tg_op in ('UPDATE', 'DELETE') then
    if old.type = 'income' then
      perform public.apply_wallet_delta(old.wallet_id, old.owner_id, -old.amount);
    elsif old.type = 'expense' then
      perform public.apply_wallet_delta(old.wallet_id, old.owner_id, old.amount);
    elsif old.type = 'transfer' then
      perform public.apply_wallet_delta(old.wallet_id, old.owner_id, old.amount);
      if old.to_wallet_id is not null then
        perform public.apply_wallet_delta(old.to_wallet_id, old.owner_id, -old.amount);
      end if;
    end if;
  end if;

  -- Apply NEW transaction effect on INSERT or UPDATE
  if tg_op in ('INSERT', 'UPDATE') then
    if new.type = 'income' then
      perform public.apply_wallet_delta(new.wallet_id, new.owner_id, new.amount);
    elsif new.type = 'expense' then
      perform public.apply_wallet_delta(new.wallet_id, new.owner_id, -new.amount);
    elsif new.type = 'transfer' then
      perform public.apply_wallet_delta(new.wallet_id, new.owner_id, -new.amount);
      if new.to_wallet_id is not null then
        perform public.apply_wallet_delta(new.to_wallet_id, new.owner_id, new.amount);
      end if;
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_handle_transaction_balance on public.transactions;
create trigger trg_handle_transaction_balance
  after insert or update or delete on public.transactions
  for each row
  execute function public.handle_transaction_balance();
