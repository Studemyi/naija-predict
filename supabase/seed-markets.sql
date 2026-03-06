-- Naija Predict – Sample Nigerian Policy/Economic Markets
-- Run this AFTER applying supabase-schema.sql.
-- Adjust titles, odds, and close dates to keep the data current.

insert into public.markets (
  slug, title, description, category, tags, status, starts_at, closes_at, min_stake, currency
) values
  ('constitution_amendment_2027', 'Will Nigeria amend its Constitution before the 2027 elections?', 'Will Nigeria amend its Constitution before the 2027 elections?', 'politics', ARRAY['constitution','elections','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('diaspora_voting_2027', 'Will diaspora voting be approved for the 2027 general elections?', 'Will diaspora voting be approved for the 2027 general elections?', 'politics', ARRAY['diaspora','voting','elections','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('electronic_transmission_elections_2027', 'Will electronic transmission of election results be mandatory nationwide in 2027?', 'Will electronic transmission of election results be mandatory nationwide in 2027?', 'politics', ARRAY['elections','electronic','INEC','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('fuel_subsidy_reintroduce_2026', 'Will the federal government reintroduce fuel subsidy by end of 2026?', 'Will the federal government reintroduce fuel subsidy by end of 2026?', 'finance', ARRAY['fuel','subsidy','government','2026'], 'open', now(), now() + interval '120 days', 10000, 'NGN'),
  ('governor_efcc_corruption_2027', 'Will a sitting governor be charged with corruption by the EFCC before 2027?', 'Will a sitting governor be charged with corruption by the EFCC before 2027?', 'politics', ARRAY['EFCC','corruption','governor','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('inflation_below_15_june_2027', 'Will inflation fall below 15% before June 2027?', 'Will inflation fall below 15% before June 2027?', 'finance', ARRAY['inflation','NBS','macro','2027'], 'open', now(), now() + interval '150 days', 10000, 'NGN'),
  ('petrol_above_1200_2026', 'Will petrol price exceed ₦1,200 per litre nationwide before end of 2026?', 'Will petrol price exceed ₦1,200 per litre nationwide before end of 2026?', 'finance', ARRAY['fuel','petrol','price','2026'], 'open', now(), now() + interval '120 days', 10000, 'NGN'),
  ('minimum_wage_increase_2027', 'Will minimum wage increase before the 2027 election cycle?', 'Will minimum wage increase before the 2027 election cycle?', 'finance', ARRAY['minimum_wage','labour','elections','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('imf_multilateral_financing_2027', 'Will Nigeria secure a new IMF or multilateral financing package before 2027?', 'Will Nigeria secure a new IMF or multilateral financing package before 2027?', 'finance', ARRAY['IMF','multilateral','debt','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('three_banks_merge_before_election', 'Will at least three Nigerian banks merge before the next general election?', 'Will at least three Nigerian banks merge before the next general election?', 'finance', ARRAY['banks','merger','CBN','elections'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('national_grid_6000mw_2027', 'Will Nigeria''s national grid average above 6,000MW supply for 30 consecutive days before 2027?', 'Will Nigeria''s national grid average above 6,000MW supply for 30 consecutive days before 2027?', 'finance', ARRAY['power','grid','infrastructure','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('crude_oil_18mbpd_2026', 'Will crude oil production consistently surpass 1.8 million barrels per day before the end of 2026?', 'Will crude oil production consistently surpass 1.8 million barrels per day before the end of 2026?', 'finance', ARRAY['oil','production','NNPC','2026'], 'open', now(), now() + interval '120 days', 10000, 'NGN'),
  ('crypto_regulation_2027', 'Will Nigeria pass comprehensive crypto regulation before 2027?', 'Will Nigeria pass comprehensive crypto regulation before 2027?', 'other', ARRAY['crypto','regulation','SEC','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('binance_resume_nigeria_2026', 'Will Binance or another major crypto exchange fully resume operations in Nigeria in 2026?', 'Will Binance or another major crypto exchange fully resume operations in Nigeria in 2026?', 'other', ARRAY['Binance','crypto','exchange','2026'], 'open', now(), now() + interval '120 days', 10000, 'NGN'),
  ('nigeria_ai_adoption_top_2026', 'Will Nigeria rank among top countries for AI adoption globally in 2026?', 'Will Nigeria rank among top countries for AI adoption globally in 2026?', 'other', ARRAY['AI','tech','adoption','2026'], 'open', now(), now() + interval '120 days', 10000, 'NGN'),
  ('nigerian_artist_grammy_next_cycle', 'Will a Nigerian artist win a Grammy in the next awards cycle?', 'Will a Nigerian artist win a Grammy in the next awards cycle?', 'entertainment', ARRAY['Grammy','music','awards'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('nollywood_2b_domestic_2027', 'Will Nollywood release a film grossing over ₦2B domestically before 2027?', 'Will Nollywood release a film grossing over ₦2B domestically before 2027?', 'entertainment', ARRAY['Nollywood','box_office','film','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('celebrity_political_ambition_2027', 'Will a major Nigerian celebrity announce a political ambition before 2027?', 'Will a major Nigerian celebrity announce a political ambition before 2027?', 'entertainment', ARRAY['celebrity','politics','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('nationwide_protests_endsars_scale_2027', 'Will nationwide protests similar in scale to #EndSARS occur before 2027?', 'Will nationwide protests similar in scale to #EndSARS occur before 2027?', 'politics', ARRAY['protests','EndSARS','civil_society','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN'),
  ('state_police_constitutional_2027', 'Will state police be constitutionally approved before the 2027 election cycle?', 'Will state police be constitutionally approved before the 2027 election cycle?', 'politics', ARRAY['state_police','constitution','security','2027'], 'open', now(), now() + interval '180 days', 10000, 'NGN')
on conflict (slug) do nothing;

-- Outcomes for each market: YES/NO only.

insert into public.market_outcomes (market_id, label, odds)
select id, 'YES', 1.7 from public.markets where slug in (
  'constitution_amendment_2027',
  'diaspora_voting_2027',
  'electronic_transmission_elections_2027',
  'fuel_subsidy_reintroduce_2026',
  'governor_efcc_corruption_2027',
  'inflation_below_15_june_2027',
  'petrol_above_1200_2026',
  'minimum_wage_increase_2027',
  'imf_multilateral_financing_2027',
  'three_banks_merge_before_election',
  'national_grid_6000mw_2027',
  'crude_oil_18mbpd_2026',
  'crypto_regulation_2027',
  'binance_resume_nigeria_2026',
  'nigeria_ai_adoption_top_2026',
  'nigerian_artist_grammy_next_cycle',
  'nollywood_2b_domestic_2027',
  'celebrity_political_ambition_2027',
  'nationwide_protests_endsars_scale_2027',
  'state_police_constitutional_2027'
);

insert into public.market_outcomes (market_id, label, odds)
select id, 'NO', 2.1 from public.markets where slug in (
  'constitution_amendment_2027',
  'diaspora_voting_2027',
  'electronic_transmission_elections_2027',
  'fuel_subsidy_reintroduce_2026',
  'governor_efcc_corruption_2027',
  'inflation_below_15_june_2027',
  'petrol_above_1200_2026',
  'minimum_wage_increase_2027',
  'imf_multilateral_financing_2027',
  'three_banks_merge_before_election',
  'national_grid_6000mw_2027',
  'crude_oil_18mbpd_2026',
  'crypto_regulation_2027',
  'binance_resume_nigeria_2026',
  'nigeria_ai_adoption_top_2026',
  'nigerian_artist_grammy_next_cycle',
  'nollywood_2b_domestic_2027',
  'celebrity_political_ambition_2027',
  'nationwide_protests_endsars_scale_2027',
  'state_police_constitutional_2027'
);
