"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import type { User, UserKyc } from "@/types/db";
import { ProfilePictureUpload } from "@/components/ProfilePictureUpload";
import { WalletBalance } from "@/components/WalletBalance";

type RecentPred = { id: string; stake_amount: number; status: string; market_outcomes?: { label: string } | { label: string }[]; created_at: string };
type FeaturedMarket = { id: string; slug: string | null; title: string; category: string };

export default function ProfilePage() {
  const supabase = createSupabaseBrowserClient();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [kyc, setKyc] = useState<UserKyc | null>(null);
  const [xpSummary, setXpSummary] = useState<{
    total_xp: number;
    level: number;
    next_level_xp: number;
  } | null>(null);
  const [recentPredictions, setRecentPredictions] = useState<RecentPred[]>([]);
  const [featuredMarkets, setFeaturedMarkets] = useState<FeaturedMarket[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user: authUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      if (!authUser) {
        // Session expired or user not logged in – send them to login.
        router.push("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("*")
        .eq("auth_user_id", authUser.id)
        .limit(1)
        .maybeSingle();

      if (profileError) {
        setError(profileError.message);
        setLoading(false);
        return;
      }

      if (profile) {
        const typedProfile = profile as User;
        setUser(typedProfile);

        const [kycRes, xpRes, predRes, marketsRes] = await Promise.all([
          supabase
            .from("user_kyc")
            .select("*")
            .eq("user_id", typedProfile.id)
            .limit(1)
            .maybeSingle(),
          supabase
            .from("user_xp_summary")
            .select("total_xp, level, next_level_xp")
            .eq("user_id", typedProfile.id)
            .maybeSingle(),
          supabase
            .from("predictions")
            .select("id, market_id, stake_amount, status, created_at, market_outcomes(label)")
            .eq("user_id", typedProfile.id)
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("markets")
            .select("id, slug, title, category")
            .eq("status", "open")
            .order("closes_at", { ascending: true })
            .limit(4)
        ]);

        if (kycRes.error) setError(kycRes.error.message);
        else if (kycRes.data) setKyc(kycRes.data as UserKyc);

        if (xpRes.data) setXpSummary(xpRes.data as { total_xp: number; level: number; next_level_xp: number });
        if (predRes.data) setRecentPredictions((predRes.data ?? []) as RecentPred[]);
        if (marketsRes.data) setFeaturedMarkets((marketsRes.data ?? []) as FeaturedMarket[]);
      }

      setLoading(false);
    };
    load();
    // We intentionally omit `supabase` from deps because the client instance is stable
    // within this component lifecycle and including it can cause unnecessary re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (user.date_of_birth) {
      const dob = new Date(user.date_of_birth);
      const age =
        (Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
      if (age < 18) {
        setError(
          "You must be at least 18 years old to use Vantage NG prediction markets."
        );
        return;
      }
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    const { error: updateError } = await supabase
      .from("users")
      .update({
        display_name: user.display_name,
        phone: user.phone,
        country: user.country,
        date_of_birth: user.date_of_birth
      })
      .eq("id", user.id);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      setMessage("Profile updated.");
    }
  };

  const handleProfilePictureUpdate = (profilePictureUrl: string) => {
    if (!user) return;
    
    setUser({ 
      ...user, 
      profile_picture_url: profilePictureUrl || null 
    });
    
    if (profilePictureUrl) {
      setMessage("Profile picture updated successfully!");
    } else {
      setMessage("Profile picture removed successfully!");
    }
    
    // Clear message after 3 seconds
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSaveKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    const payload = {
      user_id: user.id,
      bvn: kyc?.bvn ?? null,
      nin: kyc?.nin ?? null,
      id_document_url: kyc?.id_document_url ?? null
    };

    const { error: kycError } = await supabase
      .from("user_kyc")
      .upsert(payload, { onConflict: "user_id" });

    setSaving(false);
    if (kycError) {
      setError(kycError.message);
    } else {
      setMessage("KYC details saved for manual review.");
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-600">Loading profile…</div>;
  }

  if (!user) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-red-600">
          {error ?? "Unable to load your profile. Please try again or log in again."}
        </p>
      </div>
    );
  }

  const xpProgress =
    xpSummary && xpSummary.next_level_xp > 0
      ? Math.min(
          100,
          (xpSummary.total_xp / Number(xpSummary.next_level_xp)) * 100
        )
      : 0;

  return (
    <div className="space-y-8">
      <h1 className="heading-page text-primary">Profile & KYC</h1>

      {/* Merged dashboard: quick stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-primary/5 p-4 dark:bg-primary/10">
          <p className="eyebrow text-xs text-gray-600 dark:text-gray-400">Balance</p>
          <WalletBalance />
          <Link href="/wallet" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
            Wallet →
          </Link>
        </div>
        {xpSummary && (
          <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
            <p className="eyebrow text-xs text-gray-600 dark:text-gray-400">Level</p>
            <p className="text-xl font-bold text-primary">Level {xpSummary.level}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">{xpSummary.total_xp.toLocaleString()} XP</p>
            <Link href="/leaderboards" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
              Leaderboard →
            </Link>
          </div>
        )}
        <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
          <p className="eyebrow text-xs text-gray-600 dark:text-gray-400">Markets</p>
          <Link href="/markets" className="text-xl font-bold text-primary hover:underline">
            Browse markets
          </Link>
          <p className="text-sm text-gray-600 dark:text-gray-400">Place predictions on open markets</p>
        </div>
      </section>

      {recentPredictions.length > 0 && (
        <section>
          <h2 className="heading-section mb-3">Recent predictions</h2>
          <ul className="space-y-2 rounded-lg bg-white p-4 shadow dark:bg-gray-800">
            {recentPredictions.map((p) => {
              const outcome = p.market_outcomes;
              const label = outcome
                ? Array.isArray(outcome)
                  ? outcome[0]?.label
                  : (outcome as { label: string }).label
                : "Market";
              return (
                <li key={p.id} className="flex items-center justify-between border-b border-gray-100 py-2 last:border-0 dark:border-gray-700">
                  <span className="text-sm">
                    {label} · ₦{(p.stake_amount / 100).toLocaleString()}
                  </span>
                  <span className="text-xs capitalize text-gray-500">{p.status}</span>
                </li>
              );
            })}
          </ul>
          <Link href="/predictions" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
            All predictions →
          </Link>
        </section>
      )}

      {featuredMarkets.length > 0 && (
        <section>
          <h2 className="heading-section mb-3">Featured markets</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {featuredMarkets.map((m) => (
              <li key={m.id}>
                <Link
                  href={m.slug ? `/markets/${m.slug}` : `/markets/${m.id}`}
                  className="block rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition hover:border-primary/30 hover:shadow dark:border-gray-700 dark:bg-gray-800 dark:hover:border-primary/40"
                >
                  <p className="font-medium text-gray-900 dark:text-gray-100">{m.title}</p>
                  <p className="text-xs capitalize text-gray-500">{m.category}</p>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/markets" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
            View all markets →
          </Link>
        </section>
      )}

      {xpSummary && (
        <section className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
          <h2 className="heading-subsection mb-2">Level & XP</h2>
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-primary">Level {xpSummary.level}</span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {xpSummary.total_xp.toLocaleString()} XP
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {xpSummary.total_xp.toLocaleString()} / {xpSummary.next_level_xp.toLocaleString()} XP to next level
          </p>
          <Link href="/leaderboards" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
            View leaderboard →
          </Link>
        </section>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-lg bg-white p-6 shadow"
      >
        <h2 className="heading-subsection">Basic details</h2>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Profile Picture
          </label>
          <ProfilePictureUpload
            currentPictureUrl={user.profile_picture_url}
            onUploadSuccess={handleProfilePictureUpdate}
            userId={user.id}
          />
        </div>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Display name
            </label>
            <input
              type="text"
              value={user.display_name ?? ""}
              onChange={(e) =>
                setUser({ ...user, display_name: e.target.value })
              }
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Phone number
            </label>
            <input
              type="tel"
              placeholder="+2348012345678"
              value={user.phone ?? ""}
              onChange={(e) => setUser({ ...user, phone: e.target.value })}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              Use a Nigerian format, e.g. +23480xxxxxxx.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Country
            </label>
            <input
              type="text"
              value={user.country}
              onChange={(e) => setUser({ ...user, country: e.target.value })}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Date of birth
            </label>
            <input
              type="date"
              value={user.date_of_birth ?? ""}
              onChange={(e) =>
                setUser({ ...user, date_of_birth: e.target.value })
              }
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary px-4 py-2"
        >
          Save profile
        </button>
      </form>

      {!user.terms_accepted_at && (
        <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-950/30 dark:border dark:border-amber-800">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            You must accept the terms and conditions before placing predictions.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (!user) return;
              const { error: e } = await supabase
                .from("users")
                .update({ terms_accepted_at: new Date().toISOString() })
                .eq("id", user.id);
              if (!e) setUser({ ...user, terms_accepted_at: new Date().toISOString() });
            }}
            className="btn btn-primary mt-2 px-4 py-2"
          >
            I accept the terms and conditions
          </button>
        </div>
      )}

      <form
        onSubmit={handleSaveKyc}
        className="space-y-4 rounded-lg bg-white p-6 shadow"
      >
        <h2 className="heading-subsection">KYC (optional for MVP)</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              BVN
            </label>
            <input
              type="text"
              value={kyc?.bvn ?? ""}
              onChange={(e) =>
                setKyc({ ...(kyc ?? ({} as UserKyc)), bvn: e.target.value })
              }
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              NIN
            </label>
            <input
              type="text"
              value={kyc?.nin ?? ""}
              onChange={(e) =>
                setKyc({ ...(kyc ?? ({} as UserKyc)), nin: e.target.value })
              }
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              ID document URL
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={kyc?.id_document_url ?? ""}
              onChange={(e) =>
                setKyc({
                  ...(kyc ?? ({} as UserKyc)),
                  id_document_url: e.target.value
                })
              }
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
        </div>
        <p className="text-xs text-gray-500">
          These details are stored securely and reviewed manually before any
          higher limits are enabled.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary px-4 py-2"
        >
          Save KYC
        </button>
      </form>

      {message && <p className="text-sm text-green-700">{message}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

