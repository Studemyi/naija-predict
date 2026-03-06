/**
 * One-off script: Reset a user's password via Supabase Auth Admin API.
 * Usage: node scripts/reset-user-password.mjs <email> <new-password>
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local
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
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local)");
  process.exit(1);
}

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: node scripts/reset-user-password.mjs <email> <new-password>");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  const { data: userRow, error: lookupError } = await supabase
    .from("users")
    .select("auth_user_id")
    .eq("email", email)
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    console.error("Lookup error:", lookupError.message);
    process.exit(1);
  }

  if (!userRow?.auth_user_id) {
    console.error(`User not found with email: ${email}`);
    process.exit(1);
  }

  const { error: updateError } = await supabase.auth.admin.updateUserById(
    userRow.auth_user_id,
    { password }
  );

  if (updateError) {
    console.error("Password update error:", updateError.message);
    process.exit(1);
  }

  console.log(`Password updated successfully for ${email}`);
}

main();
