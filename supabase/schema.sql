-- Run this once in Supabase -> SQL Editor to create the AEO Radar leads table
create table if not exists public.aeo_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  domain text,
  plan text not null check (plan in ('starter', 'agency')),
  billing text not null check (billing in ('annual', 'monthly')),
  score integer,
  source text not null default 'trial_modal',
  created_at timestamptz not null default now()
);

create index if not exists idx_aeo_leads_created_at on public.aeo_leads (created_at desc);
create index if not exists idx_aeo_leads_email on public.aeo_leads (email);

-- Lock down direct public access; grant server-side service_role access
alter table public.aeo_leads enable row level security;
grant select, insert, update, delete on table public.aeo_leads to service_role;

-- Subscriptions table populated automatically by /api/webhooks/stripe
create table if not exists public.aeo_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  domain text,
  plan text not null check (plan in ('starter', 'agency')),
  billing text not null check (billing in ('annual', 'monthly')),
  status text not null default 'trialing',
  stripe_customer_id text,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_aeo_subscriptions_email on public.aeo_subscriptions (email);
alter table public.aeo_subscriptions enable row level security;
grant select, insert, update, delete on table public.aeo_subscriptions to service_role;

-- Historical scan snapshots for measurable Before -> After tracking (Pillar 3)
create table if not exists public.aeo_scans (
  id uuid primary key default gen_random_uuid(),
  hostname text not null,
  overall_score integer not null,
  grade text not null,
  discovery_score integer not null,
  parsability_score integer not null,
  capability_score integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_aeo_scans_hostname_created on public.aeo_scans (hostname, created_at desc);
alter table public.aeo_scans enable row level security;
grant select, insert, update, delete on table public.aeo_scans to service_role;
