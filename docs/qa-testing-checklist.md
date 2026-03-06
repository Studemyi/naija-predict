# Naija Predict – Product QA Testing Checklist

## Test Account Credentials

| Field    | Value                                                       |
| -------- | ----------------------------------------------------------- |
| Email    | pcemmanuel01@yahoo.com                                      |
| Password | _(choose a secure password, e.g. `TestAccount2025!`)_       |

Record the password used so you can verify activity in the admin dashboard.

---

## Test Flow: Signup → Fund → Predict

1. Sign up at `/signup`
2. Confirm email (if required by Supabase Auth)
3. Land on `/markets`
4. Go to Wallet (`/wallet`)
5. Deposit via Paystack
6. Place 5 predictions on existing open markets

---

## QA Checklist and Error Log

| # | Step | Expected | Actual | Error / Style Issue | Resolution |
|---|------|----------|--------|---------------------|------------|
| 1 | Sign up (pcemmanuel01@yahoo.com) | Redirect to /markets, no errors | | | |
| 2 | Load dashboard / wallet | Balance loads, no FK error | | | |
| 3 | Fund account (e.g. 700000 NGN) | Paystack flow, balance updates | | | |
| 4 | Prediction 1 (70,000–600,200 NGN) | Stake placed, balance debited | | | |
| 5 | Predictions 2–5 (various amounts) | Same as above | | | |

---

## Prediction Amounts (5 total, between 70,000 and 600,200 NGN)

| # | Amount (NGN) | Market |
|---|--------------|--------|
| 1 | 70,000       | |
| 2 | 150,000      | |
| 3 | 300,000      | |
| 4 | 450,000      | |
| 5 | 600,200      | |

---

## Error Log (Style, Function, Trigger)

Log any issues found during testing:

| # | Step | Type (Style/Function/Trigger) | Description | Resolution |
|---|------|------------------------------|-------------|------------|
|   |      |                              |             |            |
|   |      |                              |             |            |
|   |      |                              |             |            |

---

## Known / Potential Issues to Watch

1. **Wallet FK error**: Fixed via migration `fix_get_or_create_wallet_user_id`. If you still see it, verify the migration was applied.
2. **users.upsert race**: Dashboard layout runs `users.upsert` then `get_or_create_wallet`. If the upsert fails, wallet creation may fail.
3. **Balance display**: Balance is shown in NGN using `(balance / 100)`; amounts are stored in kobo.
4. **RLS**: Wallet INSERT is handled by `get_or_create_wallet` (security definer).
