-- One-time backfill: create public.users for any auth.users that don't have one yet.
insert into public.users (auth_user_id, email)
select au.id, coalesce(au.email, '')
from auth.users au
where not exists (
  select 1 from public.users u where u.auth_user_id = au.id
);
