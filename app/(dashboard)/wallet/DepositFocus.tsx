"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export function DepositFocus() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("deposit") === "1") {
      document.getElementById("deposit")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  }, [searchParams]);

  return null;
}
