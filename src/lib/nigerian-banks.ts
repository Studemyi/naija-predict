/**
 * Nigerian banks list (CBN 3-digit codes + display names) for payout/withdrawal forms.
 * Used by withdrawal form dropdown and admin display.
 */

export interface NigerianBank {
  code: string;
  name: string;
}

export const NIGERIAN_BANKS: NigerianBank[] = [
  { code: "044", name: "Access Bank" },
  { code: "023", name: "Citibank Nigeria" },
  { code: "050", name: "Ecobank Nigeria" },
  { code: "084", name: "Enterprise Bank" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "214", name: "First City Monument Bank (FCMB)" },
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "030", name: "Heritage Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "082", name: "Keystone Bank" },
  { code: "526", name: "Parallex Bank" },
  { code: "076", name: "Polaris Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "068", name: "Standard Chartered Bank" },
  { code: "232", name: "Sterling Bank" },
  { code: "100", name: "SunTrust Bank" },
  { code: "032", name: "Union Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa (UBA)" },
  { code: "215", name: "Unity Bank" },
  { code: "035", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" }
];

/** Set of valid bank codes for server-side validation */
export const NIGERIAN_BANK_CODES = new Set(NIGERIAN_BANKS.map((b) => b.code));

export function getBankNameByCode(code: string): string | undefined {
  return NIGERIAN_BANKS.find((b) => b.code === code)?.name;
}

/**
 * Structured payout details stored in transactions.metadata for withdrawal type.
 * Legacy rows may only have bank_account (string); admin supports both.
 */
export interface WithdrawalPayoutDetails {
  bank_code: string;
  bank_name: string;
  account_number: string;
  account_name: string;
}

/** Type for transactions.metadata when type is withdrawal (new or legacy) */
export type WithdrawalMetadata =
  | WithdrawalPayoutDetails
  | { bank_account?: string };
