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
