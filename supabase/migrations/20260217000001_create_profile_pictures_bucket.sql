-- Create storage bucket for profile pictures
-- Migration: 20260217000001_create_profile_pictures_bucket.sql

-- Create the profile-pictures bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-pictures',
  'profile-pictures',
  true,
  5242880, -- 5MB in bytes
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do nothing;

-- Set up Row Level Security (RLS) policies
-- Users can only upload to their own folder (user_id/)
create policy "Users can upload their own profile pictures"
on storage.objects
for insert
with check (
  bucket_id = 'profile-pictures' and
  auth.role() = 'authenticated' and
  (storage.foldername(name))[1] = auth.uid()
);

-- Users can only read their own profile pictures
create policy "Users can read their own profile pictures"
on storage.objects
for select
using (
  bucket_id = 'profile-pictures' and
  auth.role() = 'authenticated' and
  (storage.foldername(name))[1] = auth.uid()
);

-- Users can update their own profile pictures
create policy "Users can update their own profile pictures"
on storage.objects
for update
using (
  bucket_id = 'profile-pictures' and
  auth.role() = 'authenticated' and
  (storage.foldername(name))[1] = auth.uid()
)
with check (
  bucket_id = 'profile-pictures' and
  auth.role() = 'authenticated' and
  (storage.foldername(name))[1] = auth.uid()
);

-- Users can delete their own profile pictures
create policy "Users can delete their own profile pictures"
on storage.objects
for delete
using (
  bucket_id = 'profile-pictures' and
  auth.role() = 'authenticated' and
  (storage.foldername(name))[1] = auth.uid()
);

-- Public read access for profile pictures (needed for displaying images)
create policy "Profile pictures are publicly accessible"
on storage.objects
for select
using (
  bucket_id = 'profile-pictures'
);
