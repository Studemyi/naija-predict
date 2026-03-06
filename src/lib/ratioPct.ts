/**
 * Shared ratio computation for Yes/No prediction displays.
 * Single source of truth so changes propagate site-wide.
 */

export type RatioPct = { label: string; pct: number }[];

export type VolumeByOutcomeInput = { label: string; volume: number }[];

export type OutcomeWithOdds = { label: string; odds: string | number }[];

/** Sort key for outcome order: YES first, NO second, others alphabetically. */
function sortKey(label: string): number | string {
  const u = label.toUpperCase();
  if (u === "YES") return 0;
  if (u === "NO") return 1;
  return label;
}

/**
 * Compute outcome percentages from volume or odds.
 * Returns YES first, NO second (when present); other outcomes in alphabetical order.
 * Use volume when available; otherwise falls back to implied odds (1/odds).
 */
export function computeRatioPct(
  volumeByOutcome: VolumeByOutcomeInput | null | undefined,
  outcomes?: OutcomeWithOdds | null
): RatioPct | null {
  const compare = (a: { label: string }, b: { label: string }) => {
    const ka = sortKey(a.label);
    const kb = sortKey(b.label);
    if (typeof ka === "number" && typeof kb === "number") return ka - kb;
    if (typeof ka === "number") return -1;
    if (typeof kb === "number") return 1;
    return String(ka).localeCompare(String(kb));
  };

  if (volumeByOutcome && volumeByOutcome.length >= 2) {
    const total = volumeByOutcome.reduce((s, e) => s + e.volume, 0);
    if (total > 0) {
      const byLabel = new Map<string, number>();
      for (const e of volumeByOutcome) {
        const label = e.label.trim().toUpperCase();
        byLabel.set(label, (byLabel.get(label) ?? 0) + e.volume);
      }
      if (byLabel.size >= 2) {
        return [...byLabel.entries()]
          .map(([label, vol]) => ({ label, pct: Math.round((vol / total) * 100) }))
          .sort((a, b) => compare(a, b));
      }
    }
  }

  if (outcomes && outcomes.length >= 2) {
    const byLabel = new Map<string, number>();
    for (const o of outcomes) {
      const inv = 1 / Number(o.odds);
      const label = o.label.trim().toUpperCase();
      byLabel.set(label, (byLabel.get(label) ?? 0) + inv);
    }
    const sum = [...byLabel.values()].reduce((a, b) => a + b, 0);
    if (sum > 0 && byLabel.size >= 2) {
      return [...byLabel.entries()]
        .map(([label, inv]) => ({ label, pct: Math.round((inv / sum) * 100) }))
        .sort((a, b) => compare(a, b));
    }
  }

  return null;
}
