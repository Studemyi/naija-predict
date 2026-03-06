import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { NIGERIAN_BANKS } from "@/lib/nigerian-banks";
import { WalletBalance } from "@/components/WalletBalance";
import { DepositFocus } from "./DepositFocus";
import { DepositForm } from "./DepositForm";
import { WalletAlerts } from "./WalletAlerts";

interface Props {
  searchParams: Promise<{ reference?: string; trxref?: string; error?: string }>;
}

export default async function WalletPage({ searchParams }: Props) {
  const supabase = await createSupabaseServerClient();
  const params = await searchParams;

  const reference = params.reference ?? params.trxref ?? null;
  const withdrawalError = params.error ?? null;

  let depositStatus: "success" | "failed" | null = null;
  let depositPending = false;
  if (reference) {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (user) {
      const { data: appUser } = await supabase
        .from("users")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (appUser) {
        const { data: tx } = await supabase
          .from("transactions")
          .select("status")
          .eq("user_id", appUser.id)
          .eq("type", "deposit")
          .eq("provider_reference", reference)
          .maybeSingle();
        if (tx) {
          if (tx.status === "success") depositStatus = "success";
          else if (tx.status === "failed" || tx.status === "canceled")
            depositStatus = "failed";
          else depositPending = true;
        }
      }
    }
  }

  const { data: transactions } = await supabase
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-6">
      <WalletAlerts depositStatus={depositStatus} depositPending={depositPending} withdrawalError={withdrawalError} />
      <DepositFocus />
      <h1 className="heading-page text-primary">Wallet</h1>
      <div className="rounded-lg bg-primary/5 p-4 dark:bg-primary/10">
        <WalletBalance />
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <DepositForm />

        <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
          <h2 className="heading-subsection mb-2 text-sm text-gray-900 dark:text-gray-100">
            Withdrawal request
          </h2>
          <p className="caption mb-3 text-gray-600 dark:text-gray-400">
            Withdrawal requests are reviewed and approved from the admin
            dashboard in this MVP.
          </p>
          <form
            action="/api/wallet/withdraw"
            method="post"
            className="space-y-3 text-sm"
          >
            <div>
              <label htmlFor="withdraw-amount" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Amount (NGN)
              </label>
              <input
                id="withdraw-amount"
                type="number"
                name="amount"
                min={1000}
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                placeholder="e.g. 5000"
              />
            </div>
            <div>
              <label htmlFor="withdraw-bank" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Bank
              </label>
              <select
                id="withdraw-bank"
                name="bank_code"
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
              >
                <option value="">Select bank</option>
                {NIGERIAN_BANKS.map((bank) => (
                  <option key={bank.code} value={bank.code}>
                    {bank.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="withdraw-account-number" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Account number
              </label>
              <input
                id="withdraw-account-number"
                type="text"
                name="account_number"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                placeholder="10-digit NUBAN"
              />
            </div>
            <div>
              <label htmlFor="withdraw-account-name" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Account name
              </label>
              <input
                id="withdraw-account-name"
                type="text"
                name="account_name"
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                placeholder="Beneficiary name as on bank account"
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary w-full px-4 py-2"
            >
              Submit withdrawal request
            </button>
          </form>
        </div>
      </section>

      <section className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
        <h2 className="heading-subsection mb-2 text-sm text-gray-900 dark:text-gray-100">
          Recent transactions
        </h2>
        {transactions && transactions.length > 0 ? (
          <table className="w-full text-left text-xs">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2">Type</th>
                <th className="py-2">Amount</th>
                <th className="py-2">Status</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="py-2 capitalize">{t.type}</td>
                  <td className="py-2">
                    ₦{(t.amount / 100).toLocaleString("en-NG")}
                  </td>
                  <td className="py-2 capitalize text-gray-700">{t.status}</td>
                  <td className="py-2 text-gray-500">
                    {new Date(t.created_at).toLocaleString("en-NG")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-xs text-gray-500">No transactions yet.</p>
        )}
      </section>
    </div>
  );
}

