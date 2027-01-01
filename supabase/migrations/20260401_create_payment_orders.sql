-- LUX Photobooth — Midtrans Payment Orders Schema
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor (sekali saja).

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  user_email text not null,
  booth_name text,
  plan_id text not null,
  plan_name text not null,
  duration_days integer not null check (duration_days > 0),
  gross_amount integer not null check (gross_amount > 0),
  status text not null default 'pending' check (
    status in ('pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded')
  ),
  midtrans_transaction_id text,
  midtrans_transaction_status text,
  midtrans_fraud_status text,
  payment_type text,
  snap_token text,
  redirect_url text,
  pro_activated_at timestamptz,
  pro_ends_at_after timestamptz,
  raw_notification jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_orders_user_created_idx
  on public.payment_orders (user_id, created_at desc);

create index if not exists payment_orders_status_idx
  on public.payment_orders (status)
  where status = 'pending';

alter table public.payment_orders enable row level security;

-- User hanya bisa melihat riwayat transaksinya sendiri.
-- Semua INSERT / UPDATE dilakukan oleh backend (/api/midtrans) via service_role.
drop policy if exists "Users can view own payment orders" on public.payment_orders;
create policy "Users can view own payment orders"
  on public.payment_orders
  for select
  to authenticated
  using ((select auth.uid()) = user_id);
