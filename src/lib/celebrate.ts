// Pure helpers for the fill animation and the "It's all yours!" celebration.

export const CELEBRATE_LINE = "It's all yours!";

/** How long the color edge takes to glide to a new percentage. Bigger jumps take a bit longer. */
export function fillDurationMs(fromPct: number, toPct: number): number {
  const delta = Math.abs(clampPct(toPct) - clampPct(fromPct));
  if (delta === 0) return 0;
  return Math.round(Math.min(1400, 450 + delta * 12));
}

export function clampPct(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(100, pct));
}

/** Whole percents, but the first one in tenths, so the first minutes of work already move it. */
export function shownPct(pct: number): string {
  return pct > 0 && pct < 1 ? `${Math.floor(pct * 10) / 10}%` : `${Math.floor(pct)}%`;
}

/**
 * Confetti fires only when the same item crosses into 100% while the app is open.
 * Opening the app on an item that is already complete, or switching to the next item, does not fire it.
 */
export function shouldCelebrate(prev: { key: string; pct: number } | null, key: string, pct: number): boolean {
  if (!prev || prev.key !== key) return false;
  return prev.pct < 100 && pct >= 100;
}

export type ConfettiPiece = {
  x: number; // 0..1 start position across the width
  drift: number; // -1..1 sideways drift
  delay: number; // ms
  duration: number; // ms
  spin: number; // degrees per fall
  size: number; // px
  color: string;
  round: boolean;
};

export const CONFETTI_COLORS = ['#14452F', '#1FA463', '#BDE7CE', '#FFFFFF'];

/** Deterministic pieces (seeded), so tests and renders are stable. */
export function makeConfetti(count: number, seed = 7): ConfettiPiece[] {
  let s = seed >>> 0 || 1;
  const rnd = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => ({
    x: rnd(),
    drift: rnd() * 2 - 1,
    delay: Math.round(rnd() * 350),
    duration: Math.round(1300 + rnd() * 900),
    spin: Math.round((rnd() * 2 - 1) * 720),
    size: Math.round(6 + rnd() * 6),
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    round: rnd() > 0.6,
  }));
}
