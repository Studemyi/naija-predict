-- 20250216000001_add_comment_replies_likes.sql
-- Add replies and likes functionality to comments

-- Add parent_comment_id to comments table for nested replies
alter table public.comments
  add column if not exists parent_comment_id uuid references public.comments(id) on delete cascade;

create index if not exists idx_comments_parent_comment_id
  on public.comments(parent_comment_id);

-- Create comment_likes table
create table if not exists public.comment_likes (
  id uuid primary key default uuid_generate_v4(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comment_id, user_id)
);

create index if not exists idx_comment_likes_comment_id
  on public.comment_likes(comment_id);

create index if not exists idx_comment_likes_user_id
  on public.comment_likes(user_id);

alter table public.comment_likes enable row level security;

-- RLS policies for comment_likes
drop policy if exists "Anyone can view comment likes" on public.comment_likes;
create policy "Anyone can view comment likes"
on public.comment_likes
for select
using (true);

drop policy if exists "Users can like comments" on public.comment_likes;
create policy "Users can like comments"
on public.comment_likes
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

drop policy if exists "Users can unlike comments" on public.comment_likes;
create policy "Users can unlike comments"
on public.comment_likes
for delete
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);
