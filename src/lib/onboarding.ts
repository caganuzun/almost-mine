import { formatMoney, parseDollars } from './money';

// Welcome flow: first item -> pay -> share. Pure helpers so they are easy to test.

export const DEFAULT_SHARE = 20;

export type Check<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkPay(input: string): Check<number> {
  const cents = parseDollars(input);
  if (!cents) return { ok: false, error: 'Type your hourly pay, like 18.50.' };
  if (cents > 100_000) {
    // A month's or a year's pay. Do the math for them (52 weeks of 40 hours).
    const monthly = cents <= 2_000_000;
    const hourly = Math.round((monthly ? cents * 12 : cents) / 2080);
    if (hourly > 100_000) return { ok: false, error: 'That is a lot for one hour. Check it once more?' };
    return { ok: false, error: `Is that for a ${monthly ? 'month' : 'year'}? Then one hour is about ${formatMoney(hourly)}. Type that.` };
  }
  return { ok: true, value: cents };
}

/** How many of the ten coins light up for a share. A small share still lights one. */
export function coinsForShare(sharePct: number): number {
  return Math.max(1, Math.min(10, Math.round(sharePct / 10)));
}

/** "$2 of every $10": the share without percent math. */
export function shareInCoins(sharePct: number): string {
  return `${formatMoney(sharePct * 10, { whole: true })} of every $10`;
}
