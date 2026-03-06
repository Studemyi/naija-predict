-- Migration: Add news and likelihood tracking tables
-- Creates tables for storing probability history and market data sources

-- Table for storing historical probability data points
create table if not exists public.market_probability_history (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  timestamp timestamptz not null,
  yes_probability integer not null check (yes_probability >= 0 and yes_probability <= 100),
  data_source text not null default 'predictions', -- 'predictions', 'external', 'demo', 'mixed'
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_market_probability_history_market_id_timestamp
  on public.market_probability_history(market_id, timestamp desc);

create index if not exists idx_market_probability_history_timestamp
  on public.market_probability_history(timestamp desc);

-- Table for linking markets to external data sources
create table if not exists public.market_data_sources (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  source_type text not null, -- 'sports', 'finance', 'politics', 'demo', 'predictions'
  source_config jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(market_id, source_type)
);

create index if not exists idx_market_data_sources_market_id
  on public.market_data_sources(market_id);

create index if not exists idx_market_data_sources_source_type
  on public.market_data_sources(source_type);

create index if not exists idx_market_data_sources_enabled
  on public.market_data_sources(enabled);

-- Add summaries column to market_news_cache for cached AI summaries
alter table public.market_news_cache
  add column if not exists summaries jsonb;

create index if not exists idx_market_news_cache_summaries
  on public.market_news_cache using gin(summaries);

-- RLS Policies
alter table public.market_probability_history enable row level security;
alter table public.market_data_sources enable row level security;

-- Public can view probability history
create policy "Public can view market probability history"
on public.market_probability_history for select
using (true);

-- Only service role and admins can insert/update probability history
create policy "Service role and admins can manage probability history"
on public.market_probability_history for all
using (public.is_admin());

-- Public can view data sources
create policy "Public can view market data sources"
on public.market_data_sources for select
using (true);

-- Only service role and admins can manage data sources
create policy "Service role and admins can manage data sources"
on public.market_data_sources for all
using (public.is_admin());

-- Function to update updated_at timestamp
drop trigger if exists set_timestamp_market_data_sources on public.market_data_sources;
create trigger set_timestamp_market_data_sources
before update on public.market_data_sources
for each row execute procedure public.set_updated_at();
