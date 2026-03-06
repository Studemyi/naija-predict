import { redirect } from "next/navigation";

/**
 * Dashboard merged with profile. Redirect to profile (which now contains
 * balance, level, recent predictions, featured markets) or to markets
 * as the primary action surface.
 */
export default function DashboardRedirect() {
  redirect("/profile");
}
