"use client";

import { useRouter } from "next/navigation";
import { useRef, useEffect } from "react";

export function HeaderSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = inputRef.current?.value?.trim();
    if (value) {
      router.push(`/markets?q=${encodeURIComponent(value)}`);
    } else {
      router.push("/markets");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="header-search-wrapper flex flex-1 max-w-[300px] mx-2"
      role="search"
    >
      <div className="relative flex w-full items-center">
        <svg
          className="pointer-events-none absolute left-3 h-4 w-4 shrink-0 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          name="q"
          placeholder="Search markets..."
          aria-label="Search markets"
          className="header-search-input pl-9 pr-9"
        />
        <span
          className="pointer-events-none absolute right-3 text-xs text-gray-400"
          aria-hidden
        >
          /
        </span>
      </div>
    </form>
  );
}
