"use client";

import { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { loginWithEmailPassword, redirectAfterAuth } from "@/lib/authClient";

function isEmailNotConfirmedError(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes("email") && (lower.includes("confirm") || lower.includes("verified"));
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const showResend = (error ? isEmailNotConfirmedError(error) : false) || showResendConfirmation;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await loginWithEmailPassword(email, password);

    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
    setTimeout(() => {
      redirectAfterAuth();
    }, 1500);
  };

  const handleResendConfirmation = async () => {
    if (!email) return;
    setResendLoading(true);
    setResendSuccess(false);
    const supabase = createSupabaseBrowserClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    setResendLoading(false);
    if (resendError) {
      setShowResendConfirmation(true);
    } else {
      setResendSuccess(true);
    }
  };

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center bg-secondary px-4 dark:bg-gray-950">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <ThemeToggle variant="compact" />
      </div>
      <Link
        href="/"
        className="mb-4 inline-flex items-center text-xs font-medium text-gray-600 no-underline hover:text-primary hover:no-underline dark:text-gray-400 dark:hover:text-primary"
      >
        <span className="mr-1 text-base">&larr;</span>
        Go back
      </Link>
      <h1 className="heading-page mb-2 text-primary">Log in</h1>
      <p className="lead mb-6">
        You&apos;ll be redirected straight to{" "}
        <span className="font-semibold text-primary">open markets</span> after
        logging in.
      </p>
      <form
        onSubmit={handleLogin}
        className="space-y-4 rounded-lg bg-white p-6 shadow dark:border dark:border-gray-800 dark:bg-gray-900 dark:shadow-none"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
          <input
            type="email"
            name="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-primary dark:focus:ring-primary dark:focus:ring-offset-gray-900 ${email ? "bg-gray-50 dark:bg-gray-700" : "bg-white dark:bg-gray-800"}`}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
          <div className="relative mt-1">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm text-gray-900 placeholder:text-gray-500 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-primary dark:focus:ring-primary dark:focus:ring-offset-gray-900 ${password ? "bg-gray-50 dark:bg-gray-700" : "bg-white dark:bg-gray-800"}`}
              placeholder="Your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-gray-400 dark:hover:text-gray-200"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              )}
            </button>
          </div>
        </div>
        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        {success && (
          <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
            Successfully logged in! Redirecting...
          </p>
        )}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        {showResend && (
          <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Please confirm your email using the link we sent you. Didn&apos;t get it?
            </p>
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resendLoading}
              className="text-sm font-medium text-primary hover:underline disabled:opacity-50"
            >
              {resendLoading ? "Sending..." : "Resend confirmation email"}
            </button>
            {resendSuccess && (
              <p className="text-sm text-green-600 dark:text-green-400">Confirmation email sent. Check your inbox.</p>
            )}
          </div>
        )}
        <button
          type="submit"
          disabled={loading || success}
          className="btn btn-primary w-full px-4 py-2"
        >
          {loading ? "Logging in..." : success ? "Redirecting..." : "Log in"}
        </button>
        <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </main>
  );
}
