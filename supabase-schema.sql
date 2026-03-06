-- Naija Predict – Supabase Schema (MVP)
-- Run this in your Supabase SQL editor.

-- =========================
-- 1. Extensions
-- =========================
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- =========================
-- 2. Auth-Linked Users
-- =========================
create table if not exists public.users (
  id uuid primary key default uuid_generate_v4(),
  auth_user_id uuid not null unique,
  email text not null,
  display_name text,
  phone text,
  country text not null default 'NG',
  date_of_birth date,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users
  add constraint users_auth_user_id_fkey
  foreign key (auth_user_id) references auth.users (id) on delete cascade;

create index if not exists idx_users_auth_user_id on public.users(auth_user_id);

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_timestamp_users on public.users;
create trigger set_timestamp_users
before update on public.users
for each row execute procedure public.set_updated_at();

-- =========================
-- 3. KYC
-- =========================
create table if not exists public.user_kyc (
  user_id uuid primary key references public.users(id) on delete cascade,
  bvn text,
  nin text,
  id_document_url text,
  status text not null default 'pending', -- pending, verified, rejected
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_timestamp_user_kyc on public.user_kyc;
create trigger set_timestamp_user_kyc
before update on public.user_kyc
for each row execute procedure public.set_updated_at();

-- =========================
-- 4. Wallets & Ledger
-- =========================
create table if not exists public.wallets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  currency text not null default 'NGN',
  balance bigint not null default 0, -- store in kobo
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wallets_user_id on public.wallets(user_id);

-- Create wallet atomically when a user is inserted (avoids race / FK violation)
create or replace function public.create_wallet_for_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.wallets (user_id)
  values (new.id);
  return new;
end;
$$;

drop trigger if exists on_user_created_create_wallet on public.users;
create trigger on_user_created_create_wallet
  after insert on public.users
  for each row
  execute function public.create_wallet_for_new_user();

drop trigger if exists set_timestamp_wallets on public.wallets;
create trigger set_timestamp_wallets
before update on public.wallets
for each row execute procedure public.set_updated_at();

create table if not exists public.wallet_ledger (
  id uuid primary key default uuid_generate_v4(),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  type text not null, -- deposit, withdrawal, prediction_stake, prediction_payout, prediction_refund, bonus, adjustment
  amount bigint not null, -- positive for credit, negative for debit
  balance_after bigint not null,
  reference text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_ledger_wallet_id_created_at
  on public.wallet_ledger(wallet_id, created_at desc);

-- =========================
-- 5. Transactions (Deposits / Withdrawals)
-- =========================
create table if not exists public.transactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null, -- deposit, withdrawal
  status text not null default 'pending', -- pending, success, failed, canceled, reversed
  amount bigint not null,
  currency text not null default 'NGN',
  provider text not null default 'paystack',
  provider_reference text,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_id_created_at
  on public.transactions(user_id, created_at desc);

drop trigger if exists set_timestamp_transactions on public.transactions;
create trigger set_timestamp_transactions
before update on public.transactions
for each row execute procedure public.set_updated_at();

-- =========================
-- 6. Markets & Outcomes
-- =========================
create table if not exists public.markets (
  id uuid primary key default uuid_generate_v4(),
  slug text unique,
  title text not null,
  description text,
  category text not null default 'sports', -- sports, politics, entertainment, finance, other
  tags text[] default '{}',
  status text not null default 'draft', -- draft, open, closed, settled, voided
  starts_at timestamptz,
  closes_at timestamptz,
  min_stake bigint not null default 10000,
  max_stake bigint,
  max_total_exposure bigint,
  currency text not null default 'NGN',
  image_url text,
  created_by uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_markets_status_closes_at
  on public.markets(status, closes_at);

drop trigger if exists set_timestamp_markets on public.markets;
create trigger set_timestamp_markets
before update on public.markets
for each row execute procedure public.set_updated_at();

create table if not exists public.market_outcomes (
  id uuid primary key default uuid_generate_v4(),
  market_id uuid not null references public.markets(id) on delete cascade,
  label text not null,
  odds numeric(10, 2) not null, -- decimal odds
  is_winning_outcome boolean,
  created_at timestamptz not null default now()
);

create index if not exists idx_market_outcomes_market_id
  on public.market_outcomes(market_id);

-- =========================
-- 7. Predictions
-- =========================
create table if not exists public.predictions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  market_id uuid not null references public.markets(id) on delete cascade,
  market_outcome_id uuid not null references public.market_outcomes(id) on delete restrict,
  stake_amount bigint not null,
  potential_payout bigint not null,
  status text not null default 'pending', -- pending, won, lost, voided
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_predictions_user_id_created_at
  on public.predictions(user_id, created_at desc);

create index if not exists idx_predictions_market_id
  on public.predictions(market_id);

drop trigger if exists set_timestamp_predictions on public.predictions;
create trigger set_timestamp_predictions
before update on public.predictions
for each row execute procedure public.set_updated_at();

-- =========================
-- 8. XP & Gamification
-- =========================
create table if not exists public.xp_events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_type text not null, -- signup, profile_completed, first_deposit, prediction_placed, prediction_won, streak_day, achievement
  xp_delta integer not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_events_user_id_created_at
  on public.xp_events(user_id, created_at desc);

create table if not exists public.user_xp_summary (
  user_id uuid primary key references public.users(id) on delete cascade,
  total_xp bigint not null default 0,
  level integer not null default 1,
  next_level_xp bigint not null default 500,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_timestamp_user_xp_summary on public.user_xp_summary;
create trigger set_timestamp_user_xp_summary
before update on public.user_xp_summary
for each row execute procedure public.set_updated_at();

create table if not exists public.achievements (
  id uuid primary key default uuid_generate_v4(),
  slug text not null unique,
  title text not null,
  description text,
  criteria jsonb, -- flexible criteria definition
  xp_reward integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.user_achievements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index if not exists idx_user_achievements_user_id
  on public.user_achievements(user_id);

-- =========================
-- 9. Helper Functions
-- =========================

create or replace function public.get_or_create_wallet()
returns public.wallets
language plpgsql
security definer
as $$
declare
  v_wallet public.wallets;
  v_app_user_id uuid;
begin
  -- Resolve the current app user (public.users.id) from auth.uid()
  select id
  into v_app_user_id
  from public.users
  where auth_user_id = auth.uid();

  if v_app_user_id is null then
    raise exception 'No app user found for authenticated user';
  end if;

  select *
  into v_wallet
  from public.wallets
  where user_id = v_app_user_id
  limit 1;

  if v_wallet.id is null then
    insert into public.wallets (user_id)
    values (v_app_user_id)
    returning * into v_wallet;
  end if;

  return v_wallet;
end;
$$;

-- 9.2. Adjust wallet balance with ledger entry
create or replace function public.adjust_wallet_balance(
  p_wallet_id uuid,
  p_type text,
  p_amount bigint,
  p_reference text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns public.wallet_ledger
language plpgsql
security definer
as $$
declare
  v_wallet public.wallets;
  v_new_balance bigint;
  v_ledger public.wallet_ledger;
begin
  select * into v_wallet from public.wallets where id = p_wallet_id for update;
  if not found then
    raise exception 'Wallet not found';
  end if;

  v_new_balance := v_wallet.balance + p_amount;
  if v_new_balance < 0 then
    raise exception 'Insufficient balance';
  end if;

  update public.wallets
  set balance = v_new_balance,
      updated_at = now()
  where id = p_wallet_id;

  insert into public.wallet_ledger (wallet_id, type, amount, balance_after, reference, metadata)
  values (p_wallet_id, p_type, p_amount, v_new_balance, p_reference, p_metadata)
  returning * into v_ledger;

  return v_ledger;
end;
$$;

-- 9.3. Place prediction (atomic debit + prediction)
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

  -- Resolve the app user ID from auth.users.id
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

  -- Calculate potential payout using decimal odds
  v_potential_payout := floor(p_stake_amount * v_outcome.odds);

  -- Get or create wallet for this app user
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

  -- Debit wallet
  perform public.adjust_wallet_balance(
    v_wallet.id,
    'prediction_stake',
    -p_stake_amount,
    p_market_id::text,
    jsonb_build_object('market_id', p_market_id, 'outcome_id', p_outcome_id)
  );

  -- Create prediction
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

-- 9.4. Comments (per-market chat)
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

-- =========================
-- 10. RLS Policies
-- =========================
alter table public.users enable row level security;
alter table public.user_kyc enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.transactions enable row level security;
alter table public.markets enable row level security;
alter table public.market_outcomes enable row level security;
alter table public.predictions enable row level security;
alter table public.xp_events enable row level security;
alter table public.comments enable row level security;
alter table public.user_xp_summary enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;

-- Helper: check if current user is admin
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    (select is_admin from public.users where auth_user_id = auth.uid()),
    false
  );
$$;

-- Comments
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

-- Users table
drop policy if exists "Users can view self" on public.users;
create policy "Users can view self"
on public.users
for select
using (auth.uid() = auth_user_id or public.is_admin());

drop policy if exists "Users can insert self" on public.users;
create policy "Users can insert self"
on public.users
for insert
with check (auth.uid() = auth_user_id or public.is_admin());

drop policy if exists "Users can update self" on public.users;
create policy "Users can update self"
on public.users
for update
using (auth.uid() = auth_user_id or public.is_admin());

-- KYC
drop policy if exists "Users can view own kyc" on public.user_kyc;
create policy "Users can view own kyc"
on public.user_kyc
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

drop policy if exists "Users can insert own kyc" on public.user_kyc;
create policy "Users can insert own kyc"
on public.user_kyc
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

drop policy if exists "Users can update own kyc" on public.user_kyc;
create policy "Users can update own kyc"
on public.user_kyc
for update
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- Wallets
drop policy if exists "Users view own wallet" on public.wallets;
create policy "Users view own wallet"
on public.wallets
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- Wallet ledger
drop policy if exists "Users view own ledger" on public.wallet_ledger;
create policy "Users view own ledger"
on public.wallet_ledger
for select
using (
  wallet_id in (
    select w.id
    from public.wallets w
    where w.user_id in (
      select id from public.users where auth_user_id = auth.uid()
    )
  ) or public.is_admin()
);

-- Transactions
drop policy if exists "Users view own transactions" on public.transactions;
create policy "Users view own transactions"
on public.transactions
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- Markets
drop policy if exists "Anyone can view public markets" on public.markets;
create policy "Anyone can view public markets"
on public.markets
for select
using (status in ('open', 'closed', 'settled') or public.is_admin());

-- Market outcomes
drop policy if exists "Anyone can view outcomes" on public.market_outcomes;
create policy "Anyone can view outcomes"
on public.market_outcomes
for select
using (true);

-- Predictions
drop policy if exists "Users view own predictions" on public.predictions;
create policy "Users view own predictions"
on public.predictions
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

drop policy if exists "Insert predictions via function" on public.predictions;
create policy "Insert predictions via function"
on public.predictions
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  )
);

-- XP events
drop policy if exists "Users view own xp events" on public.xp_events;
create policy "Users view own xp events"
on public.xp_events
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

drop policy if exists "Users insert own xp events" on public.xp_events;
create policy "Users insert own xp events"
on public.xp_events
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- XP summary
drop policy if exists "Users view own xp summary" on public.user_xp_summary;
create policy "Users view own xp summary"
on public.user_xp_summary
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- Achievements
drop policy if exists "Anyone can view achievements" on public.achievements;
create policy "Anyone can view achievements"
on public.achievements
for select
using (true);

-- User achievements
drop policy if exists "Users view own achievements" on public.user_achievements;
create policy "Users view own achievements"
on public.user_achievements
for select
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- =========================
-- 11. Seed Achievements (Optional)
-- =========================
insert into public.achievements (slug, title, description, xp_reward)
values
  ('first_prediction', 'First Prediction', 'Place your first prediction.', 100),
  ('first_win', 'First Win', 'Win your first prediction.', 150),
  ('five_wins', 'On a Roll', 'Win 5 predictions.', 300),
  ('seven_day_streak', 'Steady Hand', 'Place predictions 7 days in a row.', 400)
on conflict (slug) do nothing;
;

-- =========================
-- 12. Site Settings (Config surface for admin)
-- =========================
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Only admins can read/write site settings
drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
on public.site_settings
for all
using (public.is_admin())
with check (public.is_admin());

-- Allow users and admins to insert and update their own transactions
drop policy if exists "Users insert own transactions" on public.transactions;
create policy "Users insert own transactions"
on public.transactions
for insert
with check (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

drop policy if exists "Users update own transactions" on public.transactions;
create policy "Users update own transactions"
on public.transactions
for update
using (
  user_id in (
    select id from public.users where auth_user_id = auth.uid()
  ) or public.is_admin()
);

-- Admins can fully manage markets (create/update/void/settle)
drop policy if exists "Admins manage markets" on public.markets;
create policy "Admins manage markets"
on public.markets
for all
using (public.is_admin())
with check (public.is_admin());

-- Helper: settle or void a market and pay out / refund predictions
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
  -- Ensure caller is an admin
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
    -- Mark winning outcome
    update public.market_outcomes
    set is_winning_outcome = (id = p_winning_outcome_id)
    where market_id = p_market_id;

    -- Pay out winners and mark losers
    for v_pred in
      select *
      from public.predictions
      where market_id = p_market_id
    loop
      if v_pred.market_outcome_id = p_winning_outcome_id then
        -- Winner: credit potential payout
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
      else
        -- Loser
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
    -- Void market: refund all stakes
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
