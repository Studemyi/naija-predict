-- Add profile picture support to users table
-- Migration: 20260217000000_add_profile_picture.sql

-- Add profile_picture_url column to users table
alter table public.users 
add column if not exists profile_picture_url text;

-- Add index for better performance if needed
create index if not exists idx_users_profile_picture_url on public.users(profile_picture_url) where profile_picture_url is not null;

-- Add comment for documentation
comment on column public.users.profile_picture_url is 'URL to the user''s profile picture stored in Supabase Storage';
