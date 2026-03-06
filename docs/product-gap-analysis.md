# Naija Predict – Product Gap Analysis

**Viewpoint:** Professional project/product manager  
**Goal:** Nigerian-focused prediction marketplace at the quality bar of Polymarket and Kalshi, with the features and trust signals consumers expect today.

**Reference:** Current [naija-predict-mvp-spec.md](../naija-predict-mvp-spec.md), [development-roadmap.md](../development-roadmap.md), codebase, and the existing production-readiness plan.

---

## Executive summary

The MVP has a solid foundation: auth, wallet schema, markets, predictions, settlement, and admin surfaces. To reach a “Polymarket/Kalshi with Nigerian focus” bar, the main gaps are: **trust and compliance**, **end-to-end money flows**, **gamification that actually runs**, **discovery and engagement**, **support and safety**, and **platform polish** (notifications, limits, observability). Below is a structured list of what is **missing** and what can be **improved**, with priorities.

---

## 1. What is missing

### 1.1 Money flows (critical – already in plan, reinforce here)

| Gap | Impact | Notes |
|-----|--------|--------|
| **Paystack webhook** | Deposits never credit wallet; users lose trust | Must verify signature, idempotent handling, credit wallet via `adjust_wallet_balance` and set transaction `success`. |
| **Withdrawal debit on approve** | Approving a payout does not debit wallet; balance and ledger inconsistent | On admin “Mark paid”, debit wallet via RPC and then set transaction success; validate balance before approve. |
| **Withdrawal balance check at request** | Users can request more than they have | Validate wallet balance (kobo) before creating pending withdrawal. |
| **Deposit success feedback** | User returns from Paystack with no clear “success/failed” | After redirect to `/wallet`, show toast or banner from transaction status (poll or read from DB). |

These are already in the production-readiness plan; they are **must-haves** before any real-money launch.

---

### 1.2 Gamification (schema exists, logic does not)

| Gap | Impact | Notes |
|-----|--------|--------|
| **XP events never written** | Leaderboards show empty or stale data; no progression feel | `xp_events` and `user_xp_summary` exist but nothing inserts/updates them. Need: (1) triggers or app logic on signup, profile completion, first deposit, `place_prediction`, settlement (prediction_won); (2) job or trigger to aggregate into `user_xp_summary`. |
| **Achievements never awarded** | Badges/achievements in schema only | Implement criteria checks (e.g. first_win, five_wins, seven_day_streak) and insert into `user_achievements` + award XP. |
| **Streaks not computed** | “Streak” mentioned in copy but not implemented | Define streak rule (e.g. at least one prediction per calendar day), compute from `predictions` or `xp_events`, and emit `streak_day` XP event. |
| **Level curve not applied** | Levels in DB but no clear progression UI | Use level thresholds (e.g. from spec: 0, 500, 1200, 2000, 3000 XP) and show progress bar and “next level” on profile and possibly header. |

Without these, the product feels static; with them, it matches the “bells and whistles” of engagement that users expect.

---

### 1.3 Trust, compliance, and safety

| Gap | Impact | Notes |
|-----|--------|--------|
| **Age gate (18+)** | Regulatory and reputational risk | Enforce at signup or profile: date of birth required, block under 18 (or show warning and block placing stakes). |
| **Staking limits** | Responsible gambling expectation | Per-user daily/weekly stake caps (configurable in `site_settings` or DB); enforce in `place_prediction` or API layer. |
| **KYC visibility** | Admins cannot act on verification | Admin list of users with KYC status and notes; optional “Request verification” or “Flag for review” for support. |
| **Source of truth for settlement** | Disputes and credibility | Per market: “Settlement source” (e.g. INEC, NBS, league site). Stored in `markets` (e.g. `resolution_source` text or URL), shown on market and in admin. |
| **Terms and risk** | Legal and user expectation | Terms and risk disclaimer accepted at signup or first stake (checkbox + timestamp stored); link in footer is good, acceptance flow is missing. |
| **Self-exclusion** | Responsible product expectation | Optional: `users.self_excluded_until` or flag; block login or stake placement when set. Can be Phase 2. |

---

### 1.4 Notifications and communication

| Gap | Impact | Notes |
|-----|--------|--------|
| **No in-app or push notifications** | Users miss settlements and payouts | Notify on: market settled (you won/lost), withdrawal approved/rejected, deposit success. Options: in-app bell + list (DB table + realtime or poll), or email via Resend/SendGrid, or both. |
| **Email transactional** | No password reset / verification flow visibility | Supabase handles email; ensure “Confirm email” and “Reset password” templates and redirect URLs are correct for production. |
| **Contact/support** | Contact page is placeholder | Replace with real channels: support email, WhatsApp link, or help-center URL; optional ticket system later. |

---

### 1.5 Discovery and engagement

| Gap | Impact | Notes |
|-----|--------|--------|
| **No “trending” or “volume”** | Feels static vs Polymarket/Kalshi | Add “volume” or “number of predictions” per market (from `predictions`); sort or filter by “Most activity” or “Trending”. |
| **No featured / pinned markets** | Hard to highlight key events | `site_settings` or `markets.featured` / `pinned_at`; show “Featured” block on home and markets list. |
| **Home for logged-in users** | Redirect to /markets is blunt | Logged-in home: dashboard summary (balance, open positions, recent activity, featured markets) instead of marketing hero. |
| **Market closing soon** | Already have closes_at; could be more prominent | “Closing in &lt; 24h” badge or section “Closing soon” on markets list. |
| **No “probability” or implied odds** | Power users expect it | Show implied probability (e.g. 1/odds) or “YES %” / “NO %” next to odds; optional chart over time if you store history later. |

---

### 1.6 Admin and operations

| Gap | Impact | Notes |
|-----|--------|--------|
| **Admin user edit** | Only is_admin toggle today | Extend to display_name, phone (and optionally email) as in plan; add “Edit user” in admin user table. |
| **Admin predictions list + void single** | Disputes and errors | Admin predictions page with filters; “Void” single prediction (refund stake) for edge cases, as in plan. |
| **Audit log** | No trace of who did what | Log admin actions (settlement, void, user edit, withdrawal approve/reject) to a table or external log; critical for disputes and compliance. |
| **Payout table: user balance** | Avoid approving over balance | Show current wallet balance next to each pending withdrawal in admin, as in plan. |

---

### 1.7 Platform polish and production

| Gap | Impact | Notes |
|-----|--------|--------|
| **Duplicate /dashboard routes** | Confusion and dead code | Remove redirect-only `app/dashboard/*` or collapse to one redirect; guard or remove `api/supabase-test` in production. |
| **No error boundary or global error UI** | Errors feel broken | Next.js error.tsx and optional global fallback; friendly message and “Go home” / “Retry”. |
| **No loading/skeleton states** | Feels slow on slow networks | Skeleton for markets list, wallet, profile, leaderboards. |
| **SEO and meta** | Weak sharing and search | Per-page meta (title, description); OG image for shared links (e.g. market page). |
| **Analytics and success metrics** | Cannot improve what you don’t measure | Events for signup, deposit, first prediction, settlement view; optional integration (Plausible, PostHog, or custom). |

---

## 2. What can be improved

### 2.1 Nigerian-specific

- **Payments:** Add Flutterwave as alternative to Paystack (optional); document USSD/bank transfer in UI.
- **Localisation:** Consider Pidgin or key strings in Nigerian English where it builds trust; keep primary language English.
- **Trust:** “Licensed” or “Regulated” badge if/when applicable; “NGN in, NGN out” and “Funds held in Nigeria” type messaging.
- **Support:** WhatsApp as first-class support channel (link + optional “Chat with us” button).
- **Referrals:** Referral code in profile and signup; reward (bonus or XP) for referred signup/deposit (roadmap backlog).

### 2.2 UX and UI

- **Landing:** Align CTAs and copy with one primary action (“Start predicting” vs “Explore markets”); social proof (e.g. “X predictions settled”) from real data.
- **Markets list:** Card layout with consistent image placeholder, category pill, closing countdown, and “Volume” or “Predictions” count.
- **Market detail:** Clear “You’re on YES/NO” if user has a position; show potential payout and countdown above the fold.
- **Wallet:** Show pending withdrawal and pending deposit separately; clear “Deposit successful” after return from Paystack.
- **Profile:** Show level, XP bar, and achievements; link to leaderboard.
- **Admin:** Simple tab or sidebar (Dashboard, Markets, Predictions, Users, Payouts); consistent primary/secondary buttons and table alignment as in plan.

### 2.3 Technical and product

- **Search:** Header search goes to `/markets?q=`; ensure markets page uses `q` for server-side or client-side filter (already does client-side). Consider full-text search (Postgres `tsvector`) for scale.
- **Realtime:** Optional: Supabase Realtime for “Market closed” or “You won” to reduce refresh.
- **API consistency:** Standardise error shape `{ error: string, code?: string }` and use HTTP status codes consistently.
- **Deposit callback:** Dedicated route `/wallet?deposit=success` or `/wallet?reference=xxx` and read transaction by reference to show success/failure.

---

## 3. Prioritisation (recommended)

**P0 – Launch blockers**

1. Paystack webhook (credit wallet on success).  
2. Withdrawal: balance check at request + debit wallet on admin approve.  
3. Deposit success feedback on return to wallet.  
4. Guard or remove supabase-test and redundant dashboard routes.

**P1 – Trust and “it works”**

5. Age gate (18+) at signup/profile.  
6. Staking limits (daily/weekly) with config in admin.  
7. Settlement source per market (display + admin).  
8. Terms/risk acceptance at signup or first stake.

**P2 – Engagement and retention**

9. XP: write events (signup, profile, first deposit, prediction_placed, prediction_won) and aggregate to `user_xp_summary`.  
10. Achievements: criteria checks and award.  
11. Streaks: definition + computation + XP.  
12. Level curve and progress bar on profile/header.  
13. Logged-in home as dashboard (balance, positions, featured).

**P3 – Operations and scale**

14. Admin: user edit (name, phone), predictions list + void single, payout table balance column, admin nav.  
15. Notifications: in-app (and/or email) for settlement, payout, deposit.  
16. Contact/support: real email and WhatsApp.  
17. Audit log for admin actions.

**P4 – Polish and growth**

18. Featured/trending markets and volume display.  
19. Error boundaries and loading skeletons.  
20. SEO and OG meta.  
21. Analytics events.  
22. Referral system (backlog).

---

## 4. Alignment with existing plan

The current production-readiness plan correctly focuses on:

- Redundant code removal and Paystack webhook + withdrawal debit.  
- Admin: payouts (with balance), user edit, predictions list + void.  
- Landing and admin UI (buttons, alignment, admin nav).  
- Production env and security.

This gap analysis **adds**:

- **Gamification implementation** (XP, achievements, streaks, levels).  
- **Trust and safety** (age, limits, settlement source, terms acceptance).  
- **Notifications and support** (in-app/email, contact).  
- **Discovery and engagement** (trending, featured, logged-in home).  
- **Operational hardening** (audit log, error/loading, SEO, analytics).  
- **Nigerian-specific** improvements (trust copy, WhatsApp, optional Flutterwave).

Together, the plan plus this document give a single product roadmap toward a Nigerian-focused, Polymarket/Kalshi-class prediction marketplace with the features and trust consumers expect today.
