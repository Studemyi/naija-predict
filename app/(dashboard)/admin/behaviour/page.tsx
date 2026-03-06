import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getBehaviourSettings } from "@/lib/siteSettings";
import { AdminPageHeader } from "../AdminPageHeader";
import { BehaviourForm } from "./BehaviourForm";

export default async function AdminBehaviourPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("is_admin")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!profile?.is_admin) {
    redirect("/markets");
  }

  const settings = await getBehaviourSettings();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Behaviour"
        caption="Maintenance mode, signups, feature flags, and site-wide announcement banner."
      />
      <div className="card p-6">
        <BehaviourForm initial={settings} />
      </div>
    </div>
  );
}
