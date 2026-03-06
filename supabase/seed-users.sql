-- Naija Predict – Demo Users and Simulated Trade Patterns (6 months)
-- Run AFTER supabase-schema.sql and seed-markets.sql.
-- All demo users share password: Demo123!
-- Phone numbers stored as TEXT to preserve leading zero.

-- =========================
-- 1. Auth users + identities (10 personas, staggered signup over 6 months)
-- =========================
-- Skip if demo users already exist (idempotent guard)
do $$
declare
  v_pwd text := crypt('Demo123!', gen_salt('bf'));
  v_created timestamptz;
  v_auth_id uuid;
  v_emails text[] := array[
    'chidi.okechukwu@demo.naijapredict.com',
    'amina.yusuf@demo.naijapredict.com',
    'olumide.adeyemi@demo.naijapredict.com',
    'efe.omowhara@demo.naijapredict.com',
    'ngozi.anyanwu@demo.naijapredict.com',
    'tunde.bakare@demo.naijapredict.com',
    'fatima.bello@demo.naijapredict.com',
    'blessing.etim@demo.naijapredict.com',
    'segun.arinze@demo.naijapredict.com',
    'danjuma.kwali@demo.naijapredict.com'
  ];
  v_names text[] := array[
    'Chidi Okechukwu',
    'Amina Yusuf',
    'Olumide Adeyemi',
    'Efe Omowhara',
    'Ngozi Anyanwu',
    'Tunde Bakare',
    'Fatima Bello',
    'Blessing Etim',
    'Segun Arinze Jr.',
    'Danjuma Kwali'
  ];
  v_phones text[] := array[
    '08030000001', '08100000002', '07030000003', '09050000004', '08020000005',
    '08110000006', '07060000007', '09020000008', '08050000009', '08140000010'
  ];
  v_offsets int[] := array[180, 160, 140, 120, 100, 80, 60, 45, 30, 15]; -- days ago for signup
  i int;
begin
  for i in 1..10 loop
    if not exists (select 1 from auth.users where email = v_emails[i]) then
      v_created := now() - (v_offsets[i] || ' days')::interval;
      v_auth_id := gen_random_uuid();

      insert into auth.users (
        id, email, encrypted_password, email_confirmed_at, role,
        created_at, updated_at, is_sso_user, is_anonymous
      ) values (
        v_auth_id,
        v_emails[i],
        v_pwd,
        v_created,
        'authenticated',
        v_created,
        v_created,
        false,
        false
      );

      insert into auth.identities (
        id, user_id, provider, provider_id, identity_data, created_at, updated_at
      ) values (
        gen_random_uuid(),
        v_auth_id,
        'email',
        v_auth_id::text,
        jsonb_build_object('email', v_emails[i], 'sub', v_auth_id::text),
        v_created,
        v_created
      );

      insert into public.users (auth_user_id, email, display_name, phone, country, created_at, updated_at)
      values (v_auth_id, v_emails[i], v_names[i], v_phones[i], 'NG', v_created, v_created)
      on conflict (auth_user_id) do update set
        display_name = excluded.display_name,
        phone = excluded.phone,
        updated_at = excluded.updated_at;
    end if;
  end loop;
end $$;

-- =========================
-- 2. Wallets + initial deposit (ledger + optional transaction)
-- =========================
insert into public.wallets (user_id, balance, created_at, updated_at)
select u.id, 0, u.created_at, u.created_at
from public.users u
where u.email like '%@demo.naijapredict.com'
  and not exists (select 1 from public.wallets w where w.user_id = u.id);

-- Initial deposit: varying per user from 2,000,000 kobo (₦20,000) to 480,500,000 kobo (₦4,805,000)
do $$
declare
  r record;
  v_deposit bigint;
begin
  for r in
    select u.id as user_id, u.created_at, w.id as wallet_id
    from public.users u
    join public.wallets w on w.user_id = u.id
    where u.email like '%@demo.naijapredict.com'
  loop
    if not exists (select 1 from public.wallet_ledger wl join public.wallets w2 on w2.id = wl.wallet_id where w2.user_id = r.user_id and wl.type = 'deposit') then
      v_deposit := 2000000 + floor(random() * (480500000 - 2000000 + 1))::bigint;
      update public.wallets set balance = balance + v_deposit, updated_at = now() where id = r.wallet_id;
      insert into public.wallet_ledger (wallet_id, type, amount, balance_after, reference, created_at)
      values (r.wallet_id, 'deposit', v_deposit, v_deposit, 'seed_initial', r.created_at + interval '1 hour');

      insert into public.transactions (user_id, type, status, amount, currency, provider, created_at, updated_at)
      values (r.user_id, 'deposit', 'success', v_deposit, 'NGN', 'paystack', r.created_at + interval '1 hour', now());
    end if;
  end loop;
end $$;

-- =========================
-- 3. Simulated predictions (persona-based counts, backdated over 6 months)
-- =========================
-- Persona prediction counts: Chidi 2, Amina 3, Olumide 22, Efe 3, Ngozi 30, Tunde 8, Fatima 0, Blessing 5, Segun 18, Danjuma 3
-- Skip if demo users already have predictions (re-run safe)
do $$
declare
  v_demo record;
  v_market_id uuid;
  v_outcome_id uuid;
  v_odds numeric;
  v_stake bigint;
  v_payout bigint;
  v_pred_created timestamptz;
  v_balance_after bigint;
  v_count int;
  v_num_pred int;
  v_pred_counts int[] := array[2, 3, 22, 3, 30, 8, 0, 5, 18, 3]; -- per demo user by insert order
  v_idx int := 0;
begin
  if exists (select 1 from public.predictions p join public.users u on u.id = p.user_id where u.email like '%@demo.naijapredict.com') then
    return;
  end if;
  for v_demo in
    select u.id as user_id, w.id as wallet_id, u.created_at as user_created_at
    from public.users u
    join public.wallets w on w.user_id = u.id
    where u.email like '%@demo.naijapredict.com'
    order by u.created_at
  loop
    v_idx := v_idx + 1;
    v_num_pred := v_pred_counts[v_idx];
    if v_num_pred = 0 then continue; end if;

    for v_count in 1..v_num_pred loop
      -- Pick a random market and one of its outcomes (YES or NO)
      select m.id, o.id, o.odds
      into v_market_id, v_outcome_id, v_odds
      from public.markets m
      join public.market_outcomes o on o.market_id = m.id
      where m.status = 'open'
      order by random()
      limit 1;

      v_stake := 10000 + (floor(random() * 40000)::bigint); -- 100–500 NGN in kobo
      v_payout := floor(v_stake * v_odds);
      -- Spread predictions after user signup; last one a few days ago
      v_pred_created := v_demo.user_created_at
        + (v_count::float / nullif(v_num_pred, 0) * extract(epoch from (now() - v_demo.user_created_at)) * interval '1 second');

      -- Insert prediction
      insert into public.predictions (user_id, market_id, market_outcome_id, stake_amount, potential_payout, status, created_at, updated_at)
      values (v_demo.user_id, v_market_id, v_outcome_id, v_stake, v_payout, 'pending', v_pred_created, v_pred_created);

      -- Debit wallet and ledger
      update public.wallets
      set balance = balance - v_stake, updated_at = v_pred_created
      where id = v_demo.wallet_id
      returning balance into v_balance_after;

      insert into public.wallet_ledger (wallet_id, type, amount, balance_after, reference, metadata, created_at)
      values (
        v_demo.wallet_id,
        'prediction_stake',
        -v_stake,
        v_balance_after,
        v_market_id::text,
        jsonb_build_object('market_id', v_market_id, 'outcome_id', v_outcome_id),
        v_pred_created
      );
    end loop;
  end loop;
end $$;
