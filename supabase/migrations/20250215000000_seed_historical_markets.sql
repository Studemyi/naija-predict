-- Naija Predict – Historical settled markets for simulated activity (won/lost predictions)
-- These are separate from open markets; slug prefix hist_ so they are not mixed with production.
-- Run after supabase-schema.sql. Idempotent: ON CONFLICT (slug) DO NOTHING.

insert into public.markets (
  slug, title, description, category, status, starts_at, closes_at, min_stake, currency, created_at, updated_at
) values
  ('hist_afcon_2024_winner', 'AFCON 2024 winner (historical)', 'Settled historical market for simulation.', 'sports', 'settled', now() - interval '5 months', now() - interval '4 months', 10000, 'NGN', now() - interval '5 months', now()),
  ('hist_nfl_week10_2024', 'NFL Week 10 2024 (historical)', 'Settled historical market for simulation.', 'sports', 'settled', now() - interval '4 months', now() - interval '4 months', 10000, 'NGN', now() - interval '4 months', now()),
  ('hist_inflation_q3_2024', 'Inflation below 20% Q3 2024 (historical)', 'Settled historical market for simulation.', 'finance', 'settled', now() - interval '5 months', now() - interval '3 months', 10000, 'NGN', now() - interval '5 months', now()),
  ('hist_grammy_2024', 'Nigerian artist Grammy 2024 (historical)', 'Settled historical market for simulation.', 'entertainment', 'settled', now() - interval '6 months', now() - interval '5 months', 10000, 'NGN', now() - interval '6 months', now()),
  ('hist_cbn_rate_dec_2024', 'CBN rate hold December 2024 (historical)', 'Settled historical market for simulation.', 'finance', 'settled', now() - interval '2 months', now() - interval '1 month', 10000, 'NGN', now() - interval '2 months', now()),
  ('hist_epl_top4_2024', 'EPL top 4 2024 (historical)', 'Settled historical market for simulation.', 'sports', 'settled', now() - interval '6 months', now() - interval '1 month', 10000, 'NGN', now() - interval '6 months', now()),
  ('hist_fuel_price_nov_2024', 'Fuel above ₦600 November 2024 (historical)', 'Settled historical market for simulation.', 'finance', 'settled', now() - interval '4 months', now() - interval '3 months', 10000, 'NGN', now() - interval '4 months', now()),
  ('hist_politics_byelection_2024', 'Opposition wins byelection 2024 (historical)', 'Settled historical market for simulation.', 'politics', 'settled', now() - interval '3 months', now() - interval '2 months', 10000, 'NGN', now() - interval '3 months', now())
on conflict (slug) do nothing;

-- Outcomes: YES and NO per market; is_winning_outcome set per market below
insert into public.market_outcomes (market_id, label, odds, is_winning_outcome)
select m.id, 'YES', 1.7, null
from public.markets m
where m.slug like 'hist_%'
  and not exists (select 1 from public.market_outcomes o where o.market_id = m.id and o.label = 'YES');

insert into public.market_outcomes (market_id, label, odds, is_winning_outcome)
select m.id, 'NO', 2.1, null
from public.markets m
where m.slug like 'hist_%'
  and not exists (select 1 from public.market_outcomes o where o.market_id = m.id and o.label = 'NO');

-- YES winning for first 4 markets, NO winning for last 4 (variety in simulation)
update public.market_outcomes o
set is_winning_outcome = (o.label = 'YES')
from public.markets m
where o.market_id = m.id and m.slug in ('hist_afcon_2024_winner', 'hist_nfl_week10_2024', 'hist_inflation_q3_2024', 'hist_grammy_2024');

update public.market_outcomes o
set is_winning_outcome = (o.label = 'NO')
from public.markets m
where o.market_id = m.id and m.slug in ('hist_cbn_rate_dec_2024', 'hist_epl_top4_2024', 'hist_fuel_price_nov_2024', 'hist_politics_byelection_2024');
