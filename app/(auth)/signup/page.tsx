"use client";

import { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { ThemeToggle } from "@/components/ThemeToggle";

const REDIRECT_AFTER_AUTH = "/markets";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailConfirmationSent(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!dateOfBirth) {
      setError("Date of birth is required.");
      return;
    }
    const dob = new Date(dateOfBirth);
    const age = (Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    if (age < 18) {
      setError("You must be at least 18 years old to use this service.");
      return;
    }

    if (!termsAccepted) {
      setError("You must accept the terms and conditions and risk disclaimer.");
      return;
    }

    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (data.session && data.user) {
      await supabase
        .from("users")
        .update({
          date_of_birth: dateOfBirth,
          terms_accepted_at: new Date().toISOString()
        })
        .eq("auth_user_id", data.user.id);
      setSuccess(true);
      setLoading(false);
      setTimeout(() => {
        window.location.href = REDIRECT_AFTER_AUTH;
      }, 1500);
      return;
    }

    if (data.user) {
      setEmailConfirmationSent(email);
    }
    setLoading(false);
  };

  const handleResendConfirmation = async () => {
    if (!emailConfirmationSent) return;
    setResendLoading(true);
    setResendSuccess(false);
    const supabase = createSupabaseBrowserClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: emailConfirmationSent
    });
    setResendLoading(false);
    if (resendError) {
      setError(resendError.message);
    } else {
      setResendSuccess(true);
      setError(null);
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
      <h1 className="heading-page mb-2 text-primary">Create account</h1>
      <p className="lead mb-6">
        Once your account is created you&apos;ll land on{" "}
        <span className="font-semibold text-primary">live Naija markets</span>{" "}
        to place your first prediction.
      </p>

      {emailConfirmationSent ? (
        <div className="space-y-4 rounded-lg bg-white p-6 shadow dark:border dark:border-gray-800 dark:bg-gray-900 dark:shadow-none">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            We sent a confirmation link to{" "}
            <a href={`mailto:${emailConfirmationSent}`} className="font-medium text-primary hover:underline">
              {emailConfirmationSent}
            </a>
            . Click it to activate your account. After confirming, you can log in below.
          </p>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resendLoading}
              className="btn btn-secondary w-full px-4 py-2"
            >
              {resendLoading ? "Sending..." : "Resend confirmation email"}
            </button>
            {resendSuccess && (
              <p className="text-sm text-green-600 dark:text-green-400">Confirmation email sent again.</p>
            )}
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
              Already confirmed?{" "}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSignup}
          className="space-y-4 rounded-lg bg-white p-6 shadow dark:border dark:border-gray-800 dark:bg-gray-900 dark:shadow-none"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <input
              type="email"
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
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm text-gray-900 placeholder:text-gray-500 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-primary dark:focus:ring-primary dark:focus:ring-offset-gray-900 ${password ? "bg-gray-50 dark:bg-gray-700" : "bg-white dark:bg-gray-800"}`}
                placeholder="Choose a secure password"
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
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm text-gray-900 placeholder:text-gray-500 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:border-primary dark:focus:ring-primary dark:focus:ring-offset-gray-900 ${confirmPassword ? "bg-gray-50 dark:bg-gray-700" : "bg-white dark:bg-gray-800"}`}
                placeholder="Confirm your password"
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
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date of birth</label>
            <input
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:text-gray-100 dark:focus:border-primary dark:focus:ring-primary dark:focus:ring-offset-gray-900"
              max={new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">You must be 18 or older.</p>
          </div>
          <div className="flex items-start gap-2">
            <input
              id="signup-terms"
              type="checkbox"
              required
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700"
            />
            <label htmlFor="signup-terms" className="text-sm text-gray-700 dark:text-gray-300">
              I am 18+ and I accept the{" "}
              <Link href="/terms" className="font-medium text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                Terms of Use
              </Link>{" "}
              and understand the risks of prediction markets.
            </label>
          </div>
          {success && (
            <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
              Account created successfully! Redirecting...
            </p>
          )}
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={loading || success}
            className="btn btn-primary w-full px-4 py-2"
          >
            {loading ? "Creating account..." : success ? "Redirecting..." : "Sign up"}
          </button>
          <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in
            </Link>
          </p>
        </form>
      )}
    </main>
  );
}

