-- Create a row in public.users when a new auth user is created, so place_prediction and
-- get_or_create_wallet can resolve public.users.id. The existing trigger on public.users
-- will then create the wallet.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (auth_user_id, email)
  values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
