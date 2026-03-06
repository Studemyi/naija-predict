-- Market views tracking for activity trend on admin dashboard
create table if not exists public.market_views (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  viewed_at timestamptz not null default now()
);

create index if not exists idx_market_views_viewed_at on public.market_views(viewed_at);
create index if not exists idx_market_views_market_id on public.market_views(market_id);

alter table public.market_views enable row level security;

-- Allow anonymous insert (for track-view API); admins can read for dashboard
create policy "Allow insert market_views"
on public.market_views for insert
with check (true);

create policy "Admins read market_views"
on public.market_views for select
using (public.is_admin());
