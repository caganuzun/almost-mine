import { formatMoney, parseDollars } from './money';

// Welcome flow: first item -> pay -> share. Pure helpers so they are easy to test.

export const DEFAULT_SHARE = 20;

export type Check<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkPay(input: string): Check<number> {
  const cents = parseDollars(input);
  if (!cents) return { ok: false, error: 'Type your hourly pay, like 18.50.' };
  if (cents > 100_000) return { ok: false, error: 'That is a lot per hour. Double check it?' };
  return { ok: true, value: cents };
}

export function checkItem(name: string, price: string): Check<{ name: string; priceCents: number }> {
  if (!name.trim()) return { ok: false, error: 'Give it a name.' };
  const priceCents = parseDollars(price);
  if (!priceCents) return { ok: false, error: 'Add a price, like 80.' };
  return { ok: true, value: { name: name.trim(), priceCents } };
}

/** How many of the ten coins light up for a share. A small share still lights one. */
export function coinsForShare(sharePct: number): number {
  return Math.max(1, Math.min(10, Math.round(sharePct / 10)));
}

/** "$2 of every $10": the share without percent math. */
export function shareInCoins(sharePct: number): string {
  return `${formatMoney(sharePct * 10, { whole: true })} of every $10`;
}
