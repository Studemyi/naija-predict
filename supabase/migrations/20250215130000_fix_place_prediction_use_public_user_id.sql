-- Fix place_prediction: wallets.user_id references public.users(id), not auth.users(id).
-- Resolve app user from auth.uid() and use that for wallet and prediction.
create or replace function public.place_prediction(
  p_market_id uuid,
  p_outcome_id uuid,
  p_stake_amount bigint
)
returns public.predictions
language plpgsql
security definer
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_user_id uuid;
  v_wallet public.wallets;
  v_market public.markets;
  v_outcome public.market_outcomes;
  v_prediction public.predictions;
  v_potential_payout bigint;
begin
  if v_auth_user_id is null then
    raise exception 'Not authenticated';
  end if;

  -- Resolve the app user ID from auth (public.users.id, not auth.uid())
  select id
  into v_user_id
  from public.users
  where auth_user_id = v_auth_user_id;

  if v_user_id is null then
    raise exception 'No app user found for authenticated user';
  end if;

  select * into v_market from public.markets where id = p_market_id for update;
  if not found then
    raise exception 'Market not found';
  end if;

  if v_market.status <> 'open' then
    raise exception 'Market not open';
  end if;

  if v_market.closes_at is not null and now() > v_market.closes_at then
    raise exception 'Market already closed';
  end if;

  if p_stake_amount < v_market.min_stake then
    raise exception 'Stake below minimum';
  end if;

  if v_market.max_stake is not null and p_stake_amount > v_market.max_stake then
    raise exception 'Stake above maximum';
  end if;

  select * into v_outcome from public.market_outcomes
  where id = p_outcome_id and market_id = p_market_id;
  if not found then
    raise exception 'Outcome not found for market';
  end if;

  v_potential_payout := floor(p_stake_amount * v_outcome.odds);

  select *
  into v_wallet
  from public.wallets
  where user_id = v_user_id
  limit 1;

  if not found then
    insert into public.wallets (user_id)
    values (v_user_id)
    returning * into v_wallet;
  end if;

  perform public.adjust_wallet_balance(
    v_wallet.id,
    'prediction_stake',
    -p_stake_amount,
    p_market_id::text,
    jsonb_build_object('market_id', p_market_id, 'outcome_id', p_outcome_id)
  );

  insert into public.predictions (
    user_id,
    market_id,
    market_outcome_id,
    stake_amount,
    potential_payout
  )
  values (
    v_user_id,
    p_market_id,
    p_outcome_id,
    p_stake_amount,
    v_potential_payout
  )
  returning * into v_prediction;

  return v_prediction;
end;
$$;
