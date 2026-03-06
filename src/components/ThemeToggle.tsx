"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "vantage-theme";

type ThemeToggleProps = { variant?: "default" | "compact" | "dropdownRow" };

export function ThemeToggle({ variant = "default" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  const applyTheme = (next: Theme) => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  // Sync React state with DOM after hydration (for correct icon)
  useEffect(() => {
    if (typeof document === "undefined") return;
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
    setMounted(true);
  }, []);

  // Always use DOM as source of truth: read current theme, apply opposite, then update state
  const handleClick = () => {
    if (typeof document === "undefined") return;
    const isDark = document.documentElement.classList.contains("dark");
    const next: Theme = isDark ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };

  const switchToLabel = theme === "light" ? "Dark mode" : "Light mode";
  const ariaLabel = theme === "light" ? "Switch to dark mode" : "Switch to light mode";

  // Sun icon (show when current theme is dark → click for light)
  const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
  // Moon icon (show when current theme is light → click for dark)
  const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );

  const compact = (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 dark:hover:text-gray-100 dark:focus:ring-offset-gray-900"
    >
      {theme === "light" ? <MoonIcon /> : <SunIcon />}
    </button>
  );

  if (variant === "compact") {
    return compact;
  }

  const dropdownRow = (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className="flex w-full flex-nowrap items-center justify-between gap-3 px-4 py-2.5 text-left text-sm text-gray-900 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary dark:text-gray-100 dark:hover:bg-gray-700/70"
      role="menuitem"
    >
      <span className="flex min-w-0 shrink items-center gap-3">
        <span className="shrink-0 text-blue-500" aria-hidden>
          {theme === "light" ? <MoonIcon /> : <SunIcon />}
        </span>
        <span className="whitespace-nowrap">{switchToLabel}</span>
      </span>
      <span
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full bg-gray-300 transition-colors dark:bg-gray-600"
        aria-hidden
      >
        <span
          className={`absolute top-0.5 inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
            theme === "dark" ? "left-0.5" : "left-[18px]"
          }`}
        />
      </span>
    </button>
  );

  if (variant === "dropdownRow") {
    return dropdownRow;
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary dark:text-gray-200 dark:hover:bg-gray-700/70"
    >
      <span>{switchToLabel}</span>
      <span
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full bg-gray-300 transition-colors dark:bg-gray-600"
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
            theme === "dark" ? "left-0.5" : "left-[18px]"
          }`}
        />
      </span>
    </button>
  );
}

