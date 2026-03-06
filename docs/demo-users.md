# Demo Users (Naija Predict)

Demo accounts for testing and demos. All accounts use the same password and have simulated prediction activity over the last 6 months.

## Shared password

- **Password:** `Demo123!`

Use this with any of the demo emails below to sign in.

## Demo accounts

| Name              | Email                                  | Phone (stored as text) |
|-------------------|----------------------------------------|-------------------------|
| Chidi Okechukwu   | chidi.okechukwu@demo.naijapredict.com  | 08030000001             |
| Amina Yusuf       | amina.yusuf@demo.naijapredict.com      | 08100000002             |
| Olumide Adeyemi   | olumide.adeyemi@demo.naijapredict.com   | 07030000003             |
| Efe Omowhara      | efe.omowhara@demo.naijapredict.com     | 09050000004             |
| Ngozi Anyanwu     | ngozi.anyanwu@demo.naijapredict.com    | 08020000005             |
| Tunde Bakare      | tunde.bakare@demo.naijapredict.com     | 08110000006             |
| Fatima Bello      | fatima.bello@demo.naijapredict.com     | 07060000007             |
| Blessing Etim     | blessing.etim@demo.naijapredict.com    | 09020000008             |
| Segun Arinze Jr.  | segun.arinze@demo.naijapredict.com     | 08050000009             |
| Danjuma Kwali     | danjuma.kwali@demo.naijapredict.com    | 08140000010             |

## Phone numbers

Phone numbers are stored as **text** in the database so that leading zeros (e.g. `08030000001`) are preserved. If you test or import data, keep the field as string, not integer.

## Seeding demo users

1. Apply the schema and market seed first:
   - `supabase-schema.sql`
   - `supabase/seed-markets.sql`
2. Create auth users and public profiles (choose one):
   - **Option A (recommended if SQL auth insert fails):** Run `npm run seed:users` (uses Supabase Auth Admin API; requires `SUPABASE_SERVICE_ROLE_KEY` and `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`). Then run **`supabase/seed-users.sql`** in the Supabase SQL editor so blocks 2 and 3 add wallets, deposits, and predictions.
   - **Option B:** Run **`supabase/seed-users.sql`** in full in the Supabase SQL editor (creates auth users via SQL; may fail on hosted Supabase if the editor role cannot insert into `auth.users`).

The seed creates:

- Auth users (so they can sign in with the password above)
- Public profile rows (display name, phone, country NG)
- Wallets with an initial deposit (random per user from ₦20,000 to ₦4,805,000, stored in kobo)
- Simulated predictions over 6 months, with persona-based activity (e.g. Chidi few bets, Ngozi many, Fatima none)

## Verifying the seed

After running the seed, confirm demo users exist in the Supabase SQL editor:

```sql
-- Count demo users in public profiles
SELECT count(*) FROM public.users WHERE email LIKE '%@demo.naijapredict.com';
-- Expect 10.

-- If 0, check whether auth users were created
SELECT count(*) FROM auth.users WHERE email LIKE '%@demo.naijapredict.com';
-- If 0, auth creation failed (e.g. SQL insert not allowed); use Option A (npm run seed:users) instead.
```

## Simulated activity (balances, won/lost, deposits, withdrawals)

To get **realistic test data** with varying balances (₦5,000–₦4,980,500), won/lost/pending prediction ratios, deposits, and withdrawals over at least 6 months:

1. Ensure migrations are applied (including `20250215000000_seed_historical_markets.sql` for historical settled markets).
2. Run **`npm run seed:activity`**. Requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
3. Optional: set `DEMO_ONLY=true` to only process demo users (`*@demo.naijapredict.com`).

This script **replaces** existing demo user activity (predictions, ledger, transactions) and sets each user’s balance and history. Admin dashboards (activity trend, users & activity, deposits, pending withdrawals) will reflect the simulated data.

## Prediction status (legacy seed)

If you only run `supabase/seed-users.sql` and do **not** run `npm run seed:activity`, all seeded predictions are **pending**. Run `npm run seed:activity` to get won/lost history and the balance range above.
