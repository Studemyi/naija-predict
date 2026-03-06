/**
 * Naija Predict – Seed demo users via Supabase Auth Admin API
 *
 * Use this when direct INSERT into auth.users from SQL fails (e.g. hosted Supabase).
 * Creates 10 auth users and 10 public.users; then run supabase/seed-users.sql
 * (blocks 2 and 3 will run; block 1 will skip because auth users already exist).
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Load from .env.local: node -e "require('fs').readFileSync('.env.local','utf8').split('\n').forEach(l=>{const m=l.match(/^([^#=]+)=(.*)$/);if(m)process.env[m[1].trim()]=m[2].trim()});require('./seed-demo-users.mjs')"
 * Or: set env vars and run node scripts/seed-demo-users.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
// Try script directory root first, then cwd (e.g. when run from npm)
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
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local)");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const DEMO_PASSWORD = "Demo123!";
const DEMO_USERS = [
  { email: "chidi.okechukwu@demo.naijapredict.com", name: "Chidi Okechukwu", phone: "08030000001", daysAgo: 180 },
  { email: "amina.yusuf@demo.naijapredict.com", name: "Amina Yusuf", phone: "08100000002", daysAgo: 160 },
  { email: "olumide.adeyemi@demo.naijapredict.com", name: "Olumide Adeyemi", phone: "07030000003", daysAgo: 140 },
  { email: "efe.omowhara@demo.naijapredict.com", name: "Efe Omowhara", phone: "09050000004", daysAgo: 120 },
  { email: "ngozi.anyanwu@demo.naijapredict.com", name: "Ngozi Anyanwu", phone: "08020000005", daysAgo: 100 },
  { email: "tunde.bakare@demo.naijapredict.com", name: "Tunde Bakare", phone: "08110000006", daysAgo: 80 },
  { email: "fatima.bello@demo.naijapredict.com", name: "Fatima Bello", phone: "07060000007", daysAgo: 60 },
  { email: "blessing.etim@demo.naijapredict.com", name: "Blessing Etim", phone: "09020000008", daysAgo: 45 },
  { email: "segun.arinze@demo.naijapredict.com", name: "Segun Arinze Jr.", phone: "08050000009", daysAgo: 30 },
  { email: "danjuma.kwali@demo.naijapredict.com", name: "Danjuma Kwali", phone: "08140000010", daysAgo: 15 },
];

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

async function main() {
  const emailToId = new Map();
  let page = 1;
  const perPage = 1000;
  while (true) {
    const { data } = await supabase.auth.admin.listUsers({ page, perPage });
    if (!data?.users?.length) break;
    data.users.forEach((user) => {
      if (user.email) emailToId.set(user.email, user.id);
    });
    if (data.users.length < perPage) break;
    page++;
  }

  for (const u of DEMO_USERS) {
    const existingId = emailToId.get(u.email);
    const created_at = daysAgo(u.daysAgo);
    if (existingId) {
      console.log("Auth user exists:", u.email);
      const { error: up } = await supabase.from("users").upsert(
        { auth_user_id: existingId, email: u.email, display_name: u.name, phone: u.phone, country: "NG", created_at, updated_at: created_at },
        { onConflict: "auth_user_id" }
      );
      if (up) console.warn("Upsert public.users:", up.message);
      continue;
    }
    const { data: created, error: authErr } = await supabase.auth.admin.createUser({
      email: u.email,
      password: DEMO_PASSWORD,
      email_confirm: true,
    });
    if (authErr) {
      console.error("Create auth user", u.email, authErr.message);
      continue;
    }
    const { error: profileErr } = await supabase.from("users").insert({
      auth_user_id: created.user.id,
      email: u.email,
      display_name: u.name,
      phone: u.phone,
      country: "NG",
      created_at,
      updated_at: created_at,
    });
    if (profileErr) console.error("Insert public.users", u.email, profileErr.message);
    else console.log("Created:", u.email);
  }
  console.log("Done. Now run supabase/seed-users.sql in the Supabase SQL editor (blocks 2 and 3 will add wallets, deposits, predictions).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
