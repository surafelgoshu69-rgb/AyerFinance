create extension if not exists "pgcrypto";

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bank text not null,
  account_mask text not null,
  balance numeric(14, 2) not null default 0,
  last_sync_at timestamptz not null default now(),
  sync_source text not null default 'SMS' check (sync_source in ('SMS', 'Manual')),
  color text not null default '#1B6B46'
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  bank text not null,
  account_mask text not null,
  direction text not null check (direction in ('IN', 'OUT')),
  principal_amount numeric(14, 2) not null,
  service_charge numeric(12, 2) not null default 0,
  vat numeric(12, 2) not null default 0,
  disaster_recovery_levy numeric(12, 2) not null default 0,
  total_debited numeric(14, 2) not null,
  counterparty text not null,
  category text not null,
  timestamp timestamptz not null default now(),
  ref_no text not null,
  receipt_url text,
  is_own_transfer boolean not null default false,
  source text not null default 'SMS' check (source in ('SMS', 'Manual')),
  constraint transactions_bank_ref_unique unique (bank, ref_no)
);

create index if not exists idx_transactions_timestamp on public.transactions (timestamp desc);
create index if not exists idx_transactions_account_id on public.transactions (account_id);

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  label text not null,
  account_id uuid references public.accounts(id) on delete set null,
  principal_borrowed numeric(14, 2) not null,
  repaid_amount numeric(14, 2) not null default 0,
  remaining_amount numeric(14, 2) not null,
  due_date timestamptz not null
);

alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.loans enable row level security;

create policy "Allow all on accounts" on public.accounts for all using (true) with check (true);
create policy "Allow all on transactions" on public.transactions for all using (true) with check (true);
create policy "Allow all on loans" on public.loans for all using (true) with check (true);
