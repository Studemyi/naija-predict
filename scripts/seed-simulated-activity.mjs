/**
 * Naija Predict – Seed simulated user activity
 *
 * For each user with a wallet: backdated deposits, predictions (won/lost/pending),
 * and withdrawals so current balance is 5,000–4,980,500 NGN and activity spans
 * at least 6 months. Uses historical settled markets (hist_*) for won/lost;
 * open markets for pending. Replaces existing demo user activity so re-runs are idempotent.
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (.env.local)
 * Optional: DEMO_ONLY=true to only process users with email like %@demo.naijapredict.com
 *
 * Run after migrations (and optionally seed-markets.sql, seed-demo-users.mjs + seed-users.sql).
 *   npm run seed:activity
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const envPath = existsSync(join(root, ".env.local"))
  ? join(root, ".env.local")
  : join(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  let content = readFileSync(envPath, "utf8");
  content = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  content.split("\n").forEach((line) => {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  });
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const demoOnly = process.env.DEMO_ONLY === "true" || process.env.DEMO_ONLY === "1";
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local)");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const KOBE_MIN = 500_000; // 5,000 NGN
const KOBE_MAX = 498_050_000; // 4,980,500 NGN
const MIN_STAKE = 10_000;
const MAX_STAKE = 50_000;
const MIN_TENURE_DAYS = 180;
const WON_RATIO = 0.4;
const LOST_RATIO = 0.45;
const PENDING_RATIO = 0.15;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randomInRange(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}
function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}
function addDays(iso, days) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
function timestampInRange(startIso, endIso, biasLastDays = 0) {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (biasLastDays > 0) {
    const lastStart = end - biasLastDays * 24 * 60 * 60 * 1000;
    if (Math.random() < 0.4) return new Date(randomInRange(lastStart, end)).toISOString();
  }
  return new Date(randomInRange(start, end)).toISOString();
}

async function ensureHistoricalMarkets() {
  const { data: existing } = await supabase.from("markets").select("id").like("slug", "hist_%").limit(1);
  if (existing?.length > 0) return;
  console.log("No historical markets found. Run migration 20250215000000_seed_historical_markets.sql first, or only pending predictions will be created.");
}

async function getHistoricalMarketsWithOutcomes() {
  const { data: markets } = await supabase
    .from("markets")
    .select("id, slug, min_stake")
    .like("slug", "hist_%")
    .eq("status", "settled");
  if (!markets?.length) return [];
  const { data: outcomes } = await supabase
    .from("market_outcomes")
    .select("id, market_id, label, odds, is_winning_outcome")
    .in("market_id", markets.map((m) => m.id));
  const byMarket = new Map();
  for (const m of markets) byMarket.set(m.id, { ...m, outcomes: [] });
  for (const o of outcomes || []) {
    const m = byMarket.get(o.market_id);
    if (m) m.outcomes.push(o);
  }
  return [...byMarket.values()].filter((m) => m.outcomes.length >= 2);
}

async function getOpenMarketsWithOutcomes() {
  const { data: markets } = await supabase
    .from("markets")
    .select("id, slug, min_stake")
    .eq("status", "open")
    .limit(50);
  if (!markets?.length) return [];
  const { data: outcomes } = await supabase
    .from("market_outcomes")
    .select("id, market_id, label, odds")
    .in("market_id", markets.map((m) => m.id));
  const byMarket = new Map();
  for (const m of markets) byMarket.set(m.id, { ...m, outcomes: [] });
  for (const o of outcomes || []) {
    const m = byMarket.get(o.market_id);
    if (m) m.outcomes.push(o);
  }
  return [...byMarket.values()].filter((m) => m.outcomes.length >= 1);
}

async function getUsersWithWallets() {
  let q = supabase.from("users").select("id, email, created_at").order("created_at", { ascending: true });
  if (demoOnly) q = q.like("email", "%@demo.naijapredict.com");
  const { data: users } = await q;
  if (!users?.length) return [];
  const { data: wallets } = await supabase.from("wallets").select("id, user_id").in("user_id", users.map((u) => u.id));
  const walletByUser = new Map((wallets || []).map((w) => [w.user_id, w]));
  return users.map((u) => ({ ...u, wallet_id: walletByUser.get(u.id)?.id }));
}

async function ensureWallet(userId) {
  const { data: existing } = await supabase.from("wallets").select("id").eq("user_id", userId).limit(1).maybeSingle();
  if (existing) return existing.id;
  const { data: created, error } = await supabase.from("wallets").insert({ user_id: userId }).select("id").single();
  if (error) throw new Error(`create wallet: ${error.message}`);
  return created.id;
}

async function clearUserActivity(userId, walletId) {
  await supabase.from("predictions").delete().eq("user_id", userId);
  await supabase.from("wallet_ledger").delete().eq("wallet_id", walletId);
  await supabase.from("transactions").delete().eq("user_id", userId);
}

function pickOutcome(market) {
  const outcomes = market.outcomes || [];
  return outcomes[randomInt(0, outcomes.length - 1)];
}

function buildTimeline(user, histMarkets, openMarkets) {
  const now = new Date().toISOString();
  const created = user.created_at;
  const sixMonthsAgo = daysAgo(MIN_TENURE_DAYS);
  const activityStart = new Date(created) < new Date(sixMonthsAgo) ? created : sixMonthsAgo;
  const activityEnd = now;
  const start = new Date(activityStart).getTime();
  const end = new Date(activityEnd).getTime();
  const twoMonthsIn = new Date(start + 60 * 24 * 60 * 60 * 1000).toISOString();

  const targetBalance = randomInRange(KOBE_MIN, KOBE_MAX);
  const numPredictions = randomInt(10, 60);
  const numWon = Math.round(numPredictions * WON_RATIO);
  const numLost = Math.round(numPredictions * LOST_RATIO);
  const numPending = Math.max(0, numPredictions - numWon - numLost);
  const numWithdrawals = randomInt(0, 3);
  const numDeposits = randomInt(1, 3);

  const events = [];
  let totalStakes = 0;
  let totalPayouts = 0;
  const predictionsMeta = [];

  for (let i = 0; i < numWon; i++) {
    if (!histMarkets.length) break;
    const market = histMarkets[randomInt(0, histMarkets.length - 1)];
    const outcome = market.outcomes.find((o) => o.is_winning_outcome === true) || market.outcomes[0];
    const stake = randomInRange(market.min_stake || MIN_STAKE, MAX_STAKE);
    const potentialPayout = Math.floor(stake * Number(outcome.odds));
    totalStakes += stake;
    totalPayouts += potentialPayout;
    const createdAt = timestampInRange(activityStart, activityEnd, 14);
    predictionsMeta.push({
      market_id: market.id,
      market_outcome_id: outcome.id,
      stake_amount: stake,
      potential_payout: potentialPayout,
      status: "won",
      created_at: createdAt,
    });
    events.push({ type: "prediction_stake", amount: -stake, created_at: createdAt, prediction: "won" });
    events.push({ type: "prediction_payout", amount: potentialPayout, created_at: createdAt });
  }
  for (let i = 0; i < numLost; i++) {
    if (!histMarkets.length) break;
    const market = histMarkets[randomInt(0, histMarkets.length - 1)];
    const outcome = market.outcomes.find((o) => o.is_winning_outcome === false) || market.outcomes[1] || market.outcomes[0];
    const stake = randomInRange(market.min_stake || MIN_STAKE, MAX_STAKE);
    totalStakes += stake;
    const createdAt = timestampInRange(activityStart, activityEnd, 14);
    predictionsMeta.push({
      market_id: market.id,
      market_outcome_id: outcome.id,
      stake_amount: stake,
      potential_payout: Math.floor(stake * Number(outcome.odds)),
      status: "lost",
      created_at: createdAt,
    });
    events.push({ type: "prediction_stake", amount: -stake, created_at: createdAt });
  }
  for (let i = 0; i < numPending; i++) {
    if (!openMarkets.length) break;
    const market = openMarkets[randomInt(0, openMarkets.length - 1)];
    const outcome = pickOutcome(market);
    const stake = randomInRange(market.min_stake || MIN_STAKE, MAX_STAKE);
    totalStakes += stake;
    const createdAt = timestampInRange(activityStart, activityEnd, 14);
    predictionsMeta.push({
      market_id: market.id,
      market_outcome_id: outcome.id,
      stake_amount: stake,
      potential_payout: Math.floor(stake * Number(outcome.odds)),
      status: "pending",
      created_at: createdAt,
    });
    events.push({ type: "prediction_stake", amount: -stake, created_at: createdAt });
  }

  const withdrawalAmounts = [];
  for (let i = 0; i < numWithdrawals; i++) {
    const amount = randomInRange(50_000, 500_000);
    const status = i === 0 && numWithdrawals >= 1 && Math.random() < 0.3 ? "pending" : "success";
    const createdAt = timestampInRange(addDays(activityStart, 90), activityEnd);
    withdrawalAmounts.push({ amount, status, created_at: createdAt });
    if (status === "success") events.push({ type: "withdrawal", amount: -amount, created_at: createdAt, status: "success" });
  }

  const totalWithdrawals = withdrawalAmounts.filter((w) => w.status === "success").reduce((s, w) => s + w.amount, 0);
  const netFromPredictions = totalPayouts - totalStakes;
  const neededFromDeposits = targetBalance + totalWithdrawals - netFromPredictions;
  const depositTotal = Math.max(neededFromDeposits, 1_000_000);
  const depositChunk = Math.floor(depositTotal / numDeposits);

  for (let i = 0; i < numDeposits; i++) {
    const amount = i === numDeposits - 1 ? depositTotal - (numDeposits - 1) * depositChunk : depositChunk;
    const createdAt = timestampInRange(activityStart, twoMonthsIn);
    events.push({ type: "deposit", amount, created_at: createdAt });
  }

  events.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  let running = 0;
  for (const e of events) {
    running += e.amount;
    if (running < 0) {
      events.find((x) => x.type === "deposit").amount += -running;
      running = 0;
    }
  }
  const finalBalance = running;
  if (finalBalance !== targetBalance) {
    events.push({
      type: "adjustment",
      amount: targetBalance - finalBalance,
      created_at: activityEnd,
      metadata: { reason: "simulation_target_balance" },
    });
  }

  return {
    events,
    predictionsMeta,
    withdrawalAmounts,
    depositTotal,
    targetBalance,
  };
}

async function insertTimeline(userId, walletId, timeline) {
  const { events, predictionsMeta, withdrawalAmounts, targetBalance } = timeline;
  let balanceAfter = 0;
  const ledgerRows = [];
  for (const e of events) {
    balanceAfter += e.amount;
    ledgerRows.push({
      wallet_id: walletId,
      type: e.type,
      amount: e.amount,
      balance_after: balanceAfter,
      reference: e.type === "prediction_stake" || e.type === "prediction_payout" ? null : "seed_sim",
      metadata: e.metadata || null,
      created_at: e.created_at,
    });
  }

  const depositEvents = events.filter((e) => e.type === "deposit");
  const transactionRows = [];
  for (const e of depositEvents) {
    transactionRows.push({
      user_id: userId,
      type: "deposit",
      status: "success",
      amount: e.amount,
      currency: "NGN",
      provider: "paystack",
      created_at: e.created_at,
      updated_at: e.created_at,
    });
  }
  for (const w of withdrawalAmounts) {
    transactionRows.push({
      user_id: userId,
      type: "withdrawal",
      status: w.status,
      amount: w.amount,
      currency: "NGN",
      provider: "paystack",
      metadata:
        w.status === "pending"
          ? {
              bank_code: "058",
              bank_name: "Guaranty Trust Bank",
              account_number: "0123456789",
              account_name: "Simulated User"
            }
          : null,
      created_at: w.created_at,
      updated_at: w.created_at,
    });
  }

  ledgerRows.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  let running = 0;
  for (const r of ledgerRows) {
    running += r.amount;
    r.balance_after = running;
  }

  for (const row of ledgerRows) {
    const { error } = await supabase.from("wallet_ledger").insert(row);
    if (error) throw new Error(`ledger insert: ${error.message}`);
  }
  for (const row of transactionRows) {
    const { error } = await supabase.from("transactions").insert(row);
    if (error) throw new Error(`transaction insert: ${error.message}`);
  }
  for (const p of predictionsMeta) {
    const { error } = await supabase.from("predictions").insert({
      user_id: userId,
      market_id: p.market_id,
      market_outcome_id: p.market_outcome_id,
      stake_amount: p.stake_amount,
      potential_payout: p.potential_payout,
      status: p.status,
      created_at: p.created_at,
      updated_at: p.created_at,
    });
    if (error) throw new Error(`prediction insert: ${error.message}`);
  }
  const { error: upErr } = await supabase.from("wallets").update({ balance: targetBalance, updated_at: new Date().toISOString() }).eq("id", walletId);
  if (upErr) throw new Error(`wallet update: ${upErr.message}`);
}

async function main() {
  await ensureHistoricalMarkets();
  const histMarkets = await getHistoricalMarketsWithOutcomes();
  const openMarkets = await getOpenMarketsWithOutcomes();
  let users = await getUsersWithWallets();
  for (const u of users) {
    if (!u.wallet_id) u.wallet_id = await ensureWallet(u.id);
  }
  users = users.filter((u) => u.wallet_id);
  if (!users.length) {
    console.log("No users with wallets found.");
    return;
  }
  const isDemo = (email) => /@demo\.naijapredict\.com$/i.test(email || "");
  for (const user of users) {
    const walletId = user.wallet_id;
    if (isDemo(user.email)) {
      await clearUserActivity(user.id, walletId);
    } else {
      const { count: predCount } = await supabase.from("predictions").select("id", { count: "exact", head: true }).eq("user_id", user.id);
      const { count: txCount } = await supabase.from("transactions").select("id", { count: "exact", head: true }).eq("user_id", user.id);
      if ((predCount || 0) > 0 || (txCount || 0) > 0) {
        console.log(`Skipping ${user.email} (already has activity).`);
        continue;
      }
    }
    const timeline = buildTimeline(user, histMarkets, openMarkets);
    await insertTimeline(user.id, walletId, timeline);
    console.log(`Simulated activity for ${user.email} (balance ₦${(timeline.targetBalance / 100).toLocaleString("en-NG")}, ${timeline.predictionsMeta.length} predictions)`);
  }
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
