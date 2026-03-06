"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { ThemeToggle } from "@/components/ThemeToggle";

interface UserMenuProps {
  displayName: string | null;
  isAdmin: boolean;
  profilePictureUrl?: string | null;
}

const menuItemClass =
  "flex items-center gap-3 px-4 py-2.5 text-sm text-gray-900 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary dark:text-gray-100 dark:hover:bg-gray-700/70";
const bottomItemClass =
  "flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary dark:text-gray-400 dark:hover:bg-gray-700/70";

function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0" />
    </svg>
  );
}
function WalletIcon({ className }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  );
}
function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}
function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}
function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}
export function UserMenu({ displayName, isAdmin, profilePictureUrl }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  const initial = (displayName || "U").charAt(0).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gray-300 bg-white text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 overflow-hidden"
      >
        {profilePictureUrl ? (
          <img
            src={profilePictureUrl}
            alt="Profile"
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{initial}</span>
        )}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:border-gray-700 dark:bg-gray-800 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
          role="menu"
        >
          {/* Top section: feature items with colored icons */}
          <div className="py-1">
            <Link
              href="/leaderboards"
              className={`block ${menuItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <TrophyIcon className="text-amber-500" />
              Leaderboards
            </Link>
            <Link
              href="/wallet"
              className={`block ${menuItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <WalletIcon className="text-emerald-600" />
              Wallet
            </Link>
            <Link
              href="/profile"
              className={`block ${menuItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <UserIcon className="text-primary" />
              Profile
            </Link>
            <Link
              href="/predictions"
              className={`block ${menuItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <ChartIcon className="text-violet-500" />
              My predictions
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`block ${menuItemClass}`}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <ShieldIcon className="text-gray-600 dark:text-gray-400" />
                Admin
              </Link>
            )}
            <div className="py-1" role="none">
              <ThemeToggle variant="dropdownRow" />
            </div>
          </div>

          <hr className="my-1 border-t border-gray-200 dark:border-gray-700" />

          {/* Bottom section: informational links */}
          <div className="py-1">
            <Link
              href="/how-it-works"
              className={`block ${bottomItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              How it works
            </Link>
            <Link
              href="/faq"
              className={`block ${bottomItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              Help Center
            </Link>
            <Link
              href="/terms"
              className={`block ${bottomItemClass}`}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              Terms of Use
            </Link>
          </div>

          <hr className="my-1 border-t border-gray-200 dark:border-gray-700" />

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              handleLogout();
            }}
            className="block w-full px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary dark:text-red-400 dark:hover:bg-red-900/20"
            role="menuitem"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
