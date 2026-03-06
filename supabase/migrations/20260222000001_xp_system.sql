-- XP system: add_xp_event and level curve; wire into signup, profile, settlement.

-- Level thresholds (XP): 0->1, 500->2, 1200->3, 2000->4, 3000->5, then +1000 per level
create or replace function public.level_from_xp(p_total_xp bigint)
returns table(level int, next_level_xp bigint)
language plpgsql
immutable
as $$
declare
  v_xp bigint := greatest(0, p_total_xp);
  v_level int := 1;
  v_next bigint := 500;
begin
  while v_xp >= v_next and v_level < 100 loop
    v_level := v_level + 1;
    case v_level
      when 2 then v_next := 1200;
      when 3 then v_next := 2000;
      when 4 then v_next := 3000;
      when 5 then v_next := 4000;
      else v_next := v_next + 1000;
    end case;
  end loop;
  level := v_level;
  next_level_xp := v_next;
  return next;
end;
$$;

-- Add XP event and update user_xp_summary (by user_id; for use in triggers and server)
create or replace function public.add_xp_event_for_user(
  p_user_id uuid,
  p_event_type text,
  p_xp_delta integer,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total bigint;
  v_level int;
  v_next_xp bigint;
begin
  insert into public.xp_events (user_id, event_type, xp_delta, metadata)
  values (p_user_id, p_event_type, p_xp_delta, p_metadata);

  select sum(xp_delta)::bigint into v_total
  from public.xp_events
  where user_id = p_user_id;

  select l.level, l.next_level_xp into v_level, v_next_xp
  from public.level_from_xp(v_total) l;

  insert into public.user_xp_summary (user_id, total_xp, level, next_level_xp, updated_at)
  values (p_user_id, v_total, v_level, v_next_xp, now())
  on conflict (user_id) do update
  set total_xp = v_total, level = v_level, next_level_xp = v_next_xp, updated_at = now();
end;
$$;

-- Resolve current user and add XP (for API/client calls with auth)
create or replace function public.add_xp_event(
  p_event_type text,
  p_xp_delta integer,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  select id into v_user_id from public.users where auth_user_id = auth.uid() limit 1;
  if v_user_id is null then
    return;
  end if;
  perform public.add_xp_event_for_user(v_user_id, p_event_type, p_xp_delta, p_metadata);
end;
$$;

-- Signup: award 100 XP when public user is created
create or replace function public.on_user_created_xp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.add_xp_event_for_user(NEW.id, 'signup', 100, '{}'::jsonb);
  return NEW;
end;
$$;

drop trigger if exists on_user_created_xp on public.users;
create trigger on_user_created_xp
  after insert on public.users
  for each row execute procedure public.on_user_created_xp();

-- Profile completed: award 50 XP when date_of_birth is set for the first time (once per user)
create or replace function public.on_profile_completed_xp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if OLD.date_of_birth is null and NEW.date_of_birth is not null then
    if not exists (select 1 from public.xp_events where user_id = NEW.id and event_type = 'profile_completed') then
      perform public.add_xp_event_for_user(NEW.id, 'profile_completed', 50, '{}'::jsonb);
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists on_profile_completed_xp on public.users;
create trigger on_profile_completed_xp
  after update on public.users
  for each row execute procedure public.on_profile_completed_xp();

-- Settlement: award 40 XP to each winner (inside settle_or_void_market)
create or replace function public.settle_or_void_market(
  p_market_id uuid,
  p_winning_outcome_id uuid default null
)
returns void
language plpgsql
security definer
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_admin_count int;
  v_market public.markets;
  v_pred public.predictions;
  v_wallet public.wallets;
begin
  select count(*)
  into v_admin_count
  from public.users
  where auth_user_id = v_auth_user_id
    and is_admin = true;

  if v_admin_count = 0 then
    raise exception 'Not authorized';
  end if;

  select *
  into v_market
  from public.markets
  where id = p_market_id
  for update;

  if not found then
    raise exception 'Market not found';
  end if;

  if v_market.status in ('settled', 'voided') then
    raise exception 'Market already settled or voided';
  end if;

  if p_winning_outcome_id is not null then
    update public.market_outcomes
    set is_winning_outcome = (id = p_winning_outcome_id)
    where market_id = p_market_id;

    for v_pred in
      select *
      from public.predictions
      where market_id = p_market_id
    loop
      if v_pred.market_outcome_id = p_winning_outcome_id then
        select *
        into v_wallet
        from public.wallets
        where user_id = v_pred.user_id
        limit 1;

        if v_wallet.id is null then
          insert into public.wallets (user_id)
          values (v_pred.user_id)
          returning * into v_wallet;
        end if;

        perform public.adjust_wallet_balance(
          v_wallet.id,
          'prediction_payout',
          v_pred.potential_payout,
          p_market_id::text,
          jsonb_build_object('market_id', p_market_id, 'prediction_id', v_pred.id)
        );

        update public.predictions
        set status = 'won',
            updated_at = now()
        where id = v_pred.id;

        perform public.add_xp_event_for_user(
          v_pred.user_id,
          'prediction_won',
          40,
          jsonb_build_object('market_id', p_market_id, 'prediction_id', v_pred.id)
        );
      else
        update public.predictions
        set status = 'lost',
            updated_at = now()
        where id = v_pred.id;
      end if;
    end loop;

    update public.markets
    set status = 'settled',
        updated_at = now()
    where id = p_market_id;
  else
    for v_pred in
      select *
      from public.predictions
      where market_id = p_market_id
    loop
      select *
      into v_wallet
      from public.wallets
      where user_id = v_pred.user_id
      limit 1;

      if v_wallet.id is null then
        insert into public.wallets (user_id)
        values (v_pred.user_id)
        returning * into v_wallet;
      end if;

      perform public.adjust_wallet_balance(
        v_wallet.id,
        'prediction_refund',
        v_pred.stake_amount,
        p_market_id::text,
        jsonb_build_object('market_id', p_market_id, 'prediction_id', v_pred.id)
      );

      update public.predictions
      set status = 'voided',
          updated_at = now()
      where id = v_pred.id;
    end loop;

    update public.markets
    set status = 'voided',
        updated_at = now()
    where id = p_market_id;
  end if;
end;
$$;
