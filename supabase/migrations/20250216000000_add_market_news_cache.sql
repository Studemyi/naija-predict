-- Market news cache table for storing fetched news articles
create table if not exists public.market_news_cache (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  provider text not null default 'third_party_api',
  articles jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now(),
  error text,
  created_at timestamptz not null default now()
);

create index if not exists idx_market_news_cache_market_id on public.market_news_cache(market_id);
create index if not exists idx_market_news_cache_fetched_at on public.market_news_cache(fetched_at desc);

alter table public.market_news_cache enable row level security;

-- Allow public read access (for displaying news on market pages)
create policy "Public can view market news cache"
on public.market_news_cache for select
using (true);

-- Only service role (via API routes) can insert/update
-- Admins can also manage via RLS check
create policy "Service role and admins can manage news cache"
on public.market_news_cache for all
using (public.is_admin());
