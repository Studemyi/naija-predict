"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createSupabaseBrowserClient();
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/reset-password`
        : "";

    const { error: authError } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo }
    );

    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    setSent(true);
  };

  if (sent) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-4 inline-flex items-center text-xs font-medium text-gray-600 hover:text-primary"
        >
          <span className="mr-1 text-base">&larr;</span>
          Go back
        </button>
        <div className="rounded-lg bg-white p-6 shadow">
          <h1 className="heading-page mb-2 text-primary">
            Check your email
          </h1>
          <p className="lead mb-6">
            We&apos;ve sent a password reset link to{" "}
            <span className="font-medium text-gray-800">{email}</span>. Click the
            link in that email to choose a new password.
          </p>
          <Link
            href="/login"
            className="inline-block text-sm font-medium text-primary hover:underline"
          >
            Back to log in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center text-xs font-medium text-gray-600 hover:text-primary"
      >
        <span className="mr-1 text-base">&larr;</span>
        Go back
      </button>
      <h1 className="heading-page mb-2 text-primary">Forgot password</h1>
      <p className="lead mb-6">
        Enter your email and we&apos;ll send you a link to reset your password.
      </p>
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg bg-white p-6 shadow"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            placeholder="you@example.com"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full px-4 py-2"
        >
          {loading ? "Sending..." : "Send reset link"}
        </button>
        <p className="text-center text-sm text-gray-600">
          <Link href="/login" className="text-primary hover:underline">
            Back to log in
          </Link>
        </p>
      </form>
    </main>
  );
}
