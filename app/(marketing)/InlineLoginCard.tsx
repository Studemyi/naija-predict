"use client";

import { useState } from "react";
import { loginWithEmailPassword, redirectAfterAuth } from "@/lib/authClient";

export function InlineLoginCard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="card-elevated w-full p-4 sm:p-5">
      <div className="flex flex-col gap-4">
        {/* Copy */}
        <div>
          <p className="body mt-0">Log in and jump straight into live markets.</p>
        </div>
        {/* Form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="inline-login-email" className="body text-gray-700 dark:text-gray-300">
              Email
            </label>
            <input
              id="inline-login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="header-search-input min-h-[44px]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="inline-login-password" className="body text-gray-700 dark:text-gray-300">
              Password
            </label>
            <div className="relative">
              <input
                id="inline-login-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="header-search-input min-h-[44px] w-full pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-200 dark:focus:ring-offset-gray-900"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {success && (
              <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200">
                Successfully logged in! Redirecting...
              </p>
            )}
            <button
              type="submit"
              disabled={loading || success}
              className="btn-cta-primary shadow-primary-glow w-full"
            >
              {loading ? "Signing in..." : success ? "Redirecting..." : "Sign in & view markets"}
            </button>
          </div>
        </form>
      </div>
      {error && (
        <p className="body mt-3 text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}

