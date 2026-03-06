"use client";

import Link from "next/link";

export function HeaderGetStarted() {
  return (
    <Link href="/login" className="header-signup-btn">
      Sign up
    </Link>
  );
}
