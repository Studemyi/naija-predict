-- 20250216000000_add_comments_table.sql
-- Per-market comments/chat with moderation metadata

create table if not exists public.comments (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  body text not null,
  status text not null default 'visible', -- visible, hidden, deleted, edited
  moderated_by uuid references public.users(id),
  moderated_at timestamptz,
  moderation_reason text,
  edited_by_user boolean not null default false,
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_market_created_at
  on public.comments(market_id, created_at desc);

create index if not exists idx_comments_status
  on public.comments(status);

drop trigger if exists set_timestamp_comments on public.comments;
create trigger set_timestamp_comments
before update on public.comments
for each row execute procedure public.set_updated_at();

alter table public.comments enable row level security;

drop policy if exists "Anyone can view visible comments" on public.comments;
create policy "Anyone can view visible comments"
on public.comments
for select
using (
  status = 'visible' or public.is_admin()
);

drop policy if exists "Users insert own comments" on public.comments;
create policy "Users insert own comments"
on public.comments
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

drop policy if exists "Users edit own visible comments" on public.comments;
create policy "Users edit own visible comments"
on public.comments
for update
using (
  status = 'visible'
  and user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
)
with check (
  status = 'visible'
  and user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

drop policy if exists "Users delete own comments" on public.comments;
create policy "Users delete own comments"
on public.comments
for delete
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

drop policy if exists "Admins manage comments" on public.comments;
create policy "Admins manage comments"
on public.comments
for all
using (public.is_admin())
with check (public.is_admin());

