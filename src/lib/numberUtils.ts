/**
 * Safely convert a value to number, returning fallback when NaN or non-finite.
 * Use for amounts (stake, payout, balance) to avoid display/calculation errors.
 */
export function safeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
