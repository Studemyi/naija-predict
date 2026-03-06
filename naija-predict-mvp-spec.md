## Naija Predict – MVP Technical & Product Specification

### 1. Vision & Product Scope

**Naija Predict** is a Nigerian‑focused prediction marketplace that lets users stake on real‑world outcomes (sports, pop culture, politics, entertainment, fintech, etc.) while earning XP, levels, and achievements.

The MVP is designed to:

- Validate market demand with a **lean but production‑ready** feature set.
- Focus primarily on **Nigerian users and NGN payments**.
- Provide clear pathways for:
  - Crypto‑friendly expansion (USDT/USDC/cUSD).
  - Mobile apps using the same backend.
  - Advanced market types later (order books, liquidity pools, etc.).

---

### 2. User Roles & Personas

#### 2.1. End User (Player)

- Nigerian resident (18+).
- Wants to predict outcomes on events they care about.
- Motivated by:
  - Fun and bragging rights.
  - Small‑stakes earnings.
  - Gamified progression (XP, levels, badges, leaderboards).

#### 2.2. Admin / Operator

- Manages markets, results, and disputes.
- Defines event descriptions, outcomes, and settlement rules.
- Oversees KYC flags, limits, and suspicious activity.

#### 2.3. Support / Compliance

- Reviews KYC and identity documents (if used later).
- Handles user complaints and withdrawal reviews.

---

### 3. High‑Level Features (MVP)

1. **Onboarding & Auth**
   - Email/password signup + email OTP (Supabase Auth).
   - Basic profile: display name, country, date of birth, referral code.
   - Simple KYC fields for MVP:
     - Full name, phone number, date of birth.
     - Optional BVN / NIN field for later manual review (not mandatory for day‑1).

2. **Wallet & Transactions**
   - Single **NGN‑equivalent** wallet for MVP (internally stored as integer minor units).
   - **Deposits**:
     - Via Paystack checkout (cards, bank transfer, USSD).
     - Store transaction references and statuses.
   - **Withdrawals**:
     - Request withdrawing to bank account (manual approval workflow in MVP).
   - **Internal Ledger**:
     - Every balance change represented as a ledger entry:
       - `deposit`, `withdrawal`, `prediction_stake`, `prediction_refund`, `prediction_payout`, `bonus`, `adjustment`.

3. **Prediction Markets**

   - **Market Types (MVP)**:
     - Binary outcome (YES/NO, Team A / Team B).
   - **Market Lifecycle**:
     1. **Draft** – Prepared by admin, not visible to users.
     2. **Open** – Users can stake.
     3. **Closed** – No more new stakes; waiting for result.
     4. **Settled** – Winning outcome chosen and payouts processed.
     5. **Voided** – Event canceled or invalid; stakes refunded.
   - Markets contain:
     - Title, description, category, tags.
     - Start/end times.
     - Minimum / maximum stake per user.
     - Global maximum exposure.
     - Settlement notes and source for results (e.g., official league site).

4. **Staking & Payouts**

   - User stakes from their wallet on a chosen outcome.
   - For MVP, use **fixed odds or admin‑set implied probabilities**:
     - Example: Team A 1.8, Team B 2.1.
   - On settlement:
     - Losing stakes are lost.
     - Winning stakes receive principal + profit.
     - Platform can optionally apply a small fee on winnings (configured per market).
   - Bad states handled:
     - Insufficient balance.
     - Market already closed or settled.

5. **Gamification**

   - **XP System**:
     - Earn XP for actions:
       - Sign up: `+100 XP`.
       - Complete profile: `+50 XP`.
       - First deposit: `+200 XP`.
       - Place prediction: `+20 XP`.
       - Win prediction: `+40 XP`.
       - Maintain streak (N days in a row placing at least one prediction).
   - **Levels**:
     - Level curve: XP thresholds (e.g., Level 1 at 0 XP, Level 2 at 500 XP, etc.).
     - Optionally unlock:
       - Higher max stake.
       - Cosmetic badges.
   - **Achievements**:
     - Predefined schema with:
       - Slug, title, description, criteria.
       - E.g., `first_win`, `five_wins`, `seven_day_streak`.
   - **Leaderboards**:
     - Weekly and all‑time XP leaderboards.
     - Leaderboard by correct predictions count (later).

6. **Content & Localization**

   - Focus on Nigerian content:
     - NPFL, EPL, Champions League, Afrobeats charts, local TV shows, elections, tech rounds, etc.
   - Content surfaces:
     - Home feed of highlighted markets.
     - Category filters (Sports, Politics, Entertainment, Finance).

7. **Admin Console (MVP‑Simple)**

   - Initial version can be:
     - Protected admin routes in the same Next.js app.
     - Admin flag in user table and RLS policies to restrict access.
   - Key admin capabilities:
     - Create/edit/delete markets.
     - Manually settle markets with final outcomes.
     - Trigger refunds / void markets.
     - View user accounts, balances, and transaction history.

---

### 4. System Architecture

- **Client**: Next.js app (SSR & SSG where appropriate).
- **Backend**:
  - Next.js API routes for:
    - Paystack webhooks.
    - Certain server‑protected actions (withdrawal approval, admin actions).
  - Supabase for:
    - Auth.
    - Database with RLS policies.
    - Edge Functions later for heavy or scheduled tasks (e.g., leaderboard recompute).

#### 4.1. Data Flow Examples

**Signup Flow**

1. User signs up via email/password.
2. Supabase creates auth user and `public.users` profile row (via trigger or app logic).
3. User fills basic profile and optional KYC fields.
4. XP event logged (`signup`, `profile_completed`).

**Deposit Flow (Paystack)**

1. User initiates deposit from UI (amount in NGN).
2. Backend calls Paystack to init transaction and returns authorization URL.
3. User completes checkout on Paystack.
4. Paystack calls your webhook endpoint with transaction event.
5. Verify signature and confirm from Paystack API.
6. On success:
   - Create `transactions` row (type `deposit`, status `success`).
   - Create corresponding `wallet_ledger` entry.
   - Update wallet balance.

**Place Prediction Flow**

1. User selects market and outcome, enters stake.
2. Frontend validates min/max constraints.
3. Backend / Supabase RPC:
   - Checks market status = `open`.
   - Checks user wallet has enough balance.
   - Debits wallet via ledger entry + balance update in a **single transaction**.
   - Creates `predictions` row.
4. XP event logged (`prediction_placed`).

**Settlement Flow (Admin)**

1. Admin selects a closed market and sets `winning_outcome`.
2. Settlement process:
   - For each prediction:
     - If winner:
       - Compute payout amount.
       - Credit wallet (ledger + balance).
     - If loser:
       - No action; stake already debited.
   - Log XP event (`prediction_won`) for winners.
3. Market status updated to `settled`.

---

### 5. Database Schema (Conceptual)

The concrete SQL is in `supabase-schema.sql`. This section explains the tables conceptually.

#### 5.1. `users`

- One‑to‑one with Supabase `auth.users` via `auth_user_id`.
- Core fields:
  - `id` (UUID, PK)
  - `auth_user_id` (UUID, unique, references `auth.users`)
  - `email`
  - `display_name`
  - `phone`
  - `country` (default `NG`)
  - `date_of_birth`
  - `is_admin` (bool)
  - `created_at`, `updated_at`

#### 5.2. `user_kyc`

- Stores optional KYC metadata.
- Fields:
  - `user_id` (FK to `users`)
  - `bvn`, `nin`, `id_document_url`, `status`
  - `notes`

#### 5.3. `wallets`

- One wallet per user initially (multi‑currency later).
- Fields:
  - `id` (PK)
  - `user_id` (FK)
  - `currency` (`NGN` default)
  - `balance` (bigint, minor units – kobo)
  - `created_at`, `updated_at`

#### 5.4. `wallet_ledger`

- Every balance change is recorded here.
- Fields:
  - `id` (PK)
  - `wallet_id` (FK)
  - `type` (`deposit`, `withdrawal`, `prediction_stake`, `prediction_payout`, `prediction_refund`, `bonus`, `adjustment`)
  - `amount` (signed: positive for credit, negative for debit)
  - `balance_after`
  - `reference` (string – connects to `transactions` or `predictions`)
  - `metadata` (JSONB)
  - `created_at`

#### 5.5. `transactions`

- Represents deposit and withdrawal intents and statuses.
- Fields:
  - `id` (PK)
  - `user_id` (FK)
  - `type` (`deposit`, `withdrawal`)
  - `status` (`pending`, `success`, `failed`, `canceled`, `reversed`)
  - `amount`
  - `provider` (`paystack`, `manual`)
  - `provider_reference`
  - `metadata` (JSONB – raw payload from Paystack, etc.)
  - `created_at`, `updated_at`

#### 5.6. `markets`

- Main prediction market entity.
- Fields:
  - `id` (PK)
  - `slug`
  - `title`
  - `description`
  - `category` (`sports`, `politics`, `entertainment`, `finance`, etc.)
  - `tags` (text[])
  - `status` (`draft`, `open`, `closed`, `settled`, `voided`)
  - `starts_at`, `closes_at`
  - `min_stake`, `max_stake`, `max_total_exposure`
  - `currency` (for payouts; `NGN` MVP)
  - `created_by` (admin user id)
  - `created_at`, `updated_at`

#### 5.7. `market_outcomes`

- Possible outcomes for a given market.
- Fields:
  - `id` (PK)
  - `market_id` (FK)
  - `label`
  - `odds` (numeric) – decimal odds.
  - `is_winning_outcome` (bool, set on settlement)

#### 5.8. `predictions`

- A user’s stake on a specific outcome.
- Fields:
  - `id` (PK)
  - `user_id` (FK)
  - `market_id` (FK)
  - `market_outcome_id` (FK)
  - `stake_amount`
  - `potential_payout`
  - `status` (`pending`, `won`, `lost`, `voided`)
  - `created_at`, `updated_at`

#### 5.9. `xp_events`

- Raw events that generate XP.
- Fields:
  - `id` (PK)
  - `user_id` (FK)
  - `event_type` (`signup`, `profile_completed`, `first_deposit`, `prediction_placed`, `prediction_won`, `streak_day`)
  - `xp_delta`
  - `metadata` (JSONB)
  - `created_at`

#### 5.10. `user_xp_summary`

- Pre‑aggregated XP and level info.
- Fields:
  - `user_id` (PK, FK)
  - `total_xp`
  - `level`
  - `next_level_xp`
  - `updated_at`

#### 5.11. `achievements` & `user_achievements`

- `achievements`:
  - `id`, `slug`, `title`, `description`, `criteria` (JSON), `xp_reward`, `created_at`.
- `user_achievements`:
  - `id`, `user_id`, `achievement_id`, `awarded_at`.

---

### 6. Security & Compliance

1. **Row Level Security (RLS)**
   - Enabled for all user‑facing tables (`users`, `wallets`, `wallet_ledger`, `transactions`, `predictions`, `xp_events`, etc.).
   - Typical policy patterns:
     - Users can only `SELECT`/`UPDATE` their own rows by `user_id`.
     - Admins (with `is_admin = true`) allowed broader access via JWT claim or role.

2. **Secrets Management**
   - Store Paystack secret keys and Supabase service role keys in:
     - `.env.local` (development).
     - Vercel Project Environment Variables (production).

3. **Payments**
   - Always validate Paystack webhook signatures.
   - Idempotency: ensure deposit processing is idempotent using provider reference.
   - Never trust amounts from client; always confirm from Paystack API.

4. **Responsible Use**
   - Enforce:
     - Minimum age (18+).
     - Daily/weekly maximum total stake per user.
   - Provide:
     - Clear terms of use and risk explanations.
     - Optional self‑exclusion flags (later).

---

### 7. API & Integration Design (High Level)

#### 7.1. Public API Routes (Next.js)

- `POST /api/auth/webhook` (Supabase optional hook or custom logic).
- `POST /api/payments/paystack/webhook`
- `POST /api/payments/paystack/init` – Initiate transaction, return auth URL.
- `POST /api/wallet/withdraw` – Create withdrawal request.
- `POST /api/admin/markets` – Create/update (admin‑only).
- `POST /api/admin/markets/:id/settle` – Settlement action.

#### 7.2. Supabase Client Usage

Frontend:

- Use Supabase JS client with RLS for:
  - Reading markets.
  - Reading/writing predictions for the current user.
  - Reading wallet balances and history.

Backend:

- Use Supabase Admin / Service Role key on server routes for:
  - Paystack webhook handling.
  - Admin operations.
  - Non‑user isolated aggregations (leaderboards).

---

### 8. Gamification Design Details

#### 8.1. XP Curve

Example simple curve:

- Level 1: 0 XP
- Level 2: 500 XP
- Level 3: 1,200 XP
- Level 4: 2,000 XP
- Level 5: 3,000 XP
- Then linear or slightly exponential growth.

#### 8.2. Streaks

- User gets a `streak_day` XP event if:
  - At least one prediction placed in a 24h window.
- Track:
  - Current streak length.
  - Longest streak.

#### 8.3. Achievements (Sample Set)

- `first_prediction` – Place first prediction.
- `first_win` – Win first market.
- `five_wins` – Win 5 markets.
- `seven_day_streak` – Predict 7 days in a row.
- `big_baller` – Win payout above a configured NGN threshold.

---

### 9. Non‑Functional Requirements

- **Performance**
  - Markets and feeds cached using Next.js ISR or server caching.
  - Appropriate DB indexes on:
    - `markets.status`, `markets.closes_at`.
    - `predictions.user_id`, `predictions.market_id`.
    - `wallet_ledger.wallet_id`, `wallet_ledger.created_at`.

- **Reliability**
  - Wallet operations always use DB transactions.
  - Idempotent webhook/event handling.

- **Scalability**
  - Designed to grow from hundreds to tens of thousands of users without major redesign.

- **Observability**
  - Basic logging for:
    - Payment events (Paystack webhooks).
    - Market settlements.
    - Admin actions.

---

### 10. Success Metrics (MVP)

- **Product Metrics**
  - Number of verified/active users.
  - Weekly active predictors.
  - Average number of predictions per active user per week.
  - Deposit conversion rate.

- **Engagement Metrics**
  - Average level and XP per active user.
  - Streak completion and drop‑off points.
  - Leaderboard participation.

- **Reliability Metrics**
  - Payment failure rate due to integration issues.
  - Incident counts related to incorrect settlements or wallet mismatches.

---

### 11. Roadmap Linkage

Implementation sequencing and granular tasks are detailed in `development-roadmap.md`.  
This spec defines **what** the system should do; the roadmap describes **when and how** to implement each piece.

