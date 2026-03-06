import { createSupabaseServerClient } from "@/lib/supabaseServer";

export default async function LeaderboardsPage() {
  const supabase = await createSupabaseServerClient();

  const { data: xp } = await supabase
    .from("user_xp_summary")
    .select("user_id, total_xp, level")
    .order("total_xp", { ascending: false })
    .limit(50);

  const { data: users } = await supabase
    .from("users")
    .select("id, display_name, email");

  const userMap = new Map<string, { display_name: string | null; email: string }>();
  users?.forEach((u) =>
    userMap.set(u.id, { display_name: u.display_name, email: u.email })
  );

  return (
    <div className="space-y-4">
      <h1 className="heading-page text-primary">Leaderboards</h1>
      <p className="lead">
        Ranked by total XP from actions like predictions, wins, deposits, and
        streaks.
      </p>
      <section className="rounded-lg bg-white p-4 shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b text-gray-500">
            <tr>
              <th className="py-2">#</th>
              <th className="py-2">Player</th>
              <th className="py-2">Level</th>
              <th className="py-2">XP</th>
            </tr>
          </thead>
          <tbody>
            {xp?.map((row, idx) => {
              const profile = userMap.get(row.user_id);
              return (
                <tr key={row.user_id} className="border-b last:border-0">
                  <td className="py-2">{idx + 1}</td>
                  <td className="py-2">
                    {profile?.display_name ?? profile?.email ?? "Player"}
                  </td>
                  <td className="py-2">{row.level}</td>
                  <td className="py-2">{row.total_xp}</td>
                </tr>
              );
            }) ?? (
              <tr>
                <td colSpan={4} className="py-2 text-gray-500">
                  No XP data yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

