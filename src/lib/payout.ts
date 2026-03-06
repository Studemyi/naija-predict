export function calculatePayout(stake: number, odds: number): number {
  if (stake <= 0 || odds <= 0) return 0;
  return Math.floor(stake * odds);
}

