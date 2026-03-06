-- P1 Trust & safety: terms acceptance, settlement source, schema support for staking limits

-- Users: record when terms were accepted (at signup or first stake)
alter table public.users
  add column if not exists terms_accepted_at timestamptz;

comment on column public.users.terms_accepted_at is 'When the user accepted terms/risk; required before placing stakes.';

-- Markets: source used for settlement (e.g. INEC, league site URL)
alter table public.markets
  add column if not exists resolution_source text;

comment on column public.markets.resolution_source is 'Source of truth for settlement (e.g. official result URL or description).';
