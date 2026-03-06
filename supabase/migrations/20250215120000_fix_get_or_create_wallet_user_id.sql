-- Fix get_or_create_wallet to use public.users.id instead of auth.uid()
-- wallets.user_id references public.users(id), not auth.users(id)
create or replace function public.get_or_create_wallet()
returns public.wallets
language plpgsql
security definer
as $$
declare
  v_wallet public.wallets;
  v_app_user_id uuid;
begin
  select id into v_app_user_id
  from public.users
  where auth_user_id = auth.uid();

  if v_app_user_id is null then
    raise exception 'No app user found for authenticated user';
  end if;

  select * into v_wallet from public.wallets
  where user_id = v_app_user_id limit 1;

  if v_wallet.id is null then
    insert into public.wallets (user_id)
    values (v_app_user_id)
    returning * into v_wallet;
  end if;

  return v_wallet;
end;
$$;
