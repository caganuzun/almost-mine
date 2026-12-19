import { formatMoney, parseDollars, wantsPerHourCents } from './money';

// Welcome flow: pay -> share -> first item. Pure helpers so they are easy to test.

export const SHARE_CHOICES = [10, 20, 30, 50] as const;
export const DEFAULT_SHARE = 20;

export type Check<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkPay(input: string): Check<number> {
  const cents = parseDollars(input);
  if (!cents) return { ok: false, error: 'Type your hourly pay, like 18.50.' };
  if (cents > 100_000) return { ok: false, error: 'That is a lot per hour. Double check it?' };
  return { ok: true, value: cents };
}

export function checkShare(input: string): Check<number> {
  const n = Number(input.trim().replace('%', ''));
  if (!Number.isFinite(n) || input.trim() === '') return { ok: false, error: 'Pick a share between 1 and 100.' };
  const pct = Math.round(n);
  if (pct < 1 || pct > 100) return { ok: false, error: 'Pick a share between 1 and 100.' };
  return { ok: true, value: pct };
}

export function checkItem(name: string, price: string): Check<{ name: string; priceCents: number }> {
  if (!name.trim()) return { ok: false, error: 'Give it a name.' };
  const priceCents = parseDollars(price);
  if (!priceCents) return { ok: false, error: 'Add a price, like 80.' };
  return { ok: true, value: { name: name.trim(), priceCents } };
}

/** "Every hour of work adds $4 to your wants." */
export function shareLine(hourlyCents: number, sharePct: number): string {
  const perHour = Math.round(wantsPerHourCents({ hourlyCents, sharePct }));
  return `Every hour of work adds ${formatMoney(perHour, { whole: true })} to your wants.`;
}

/**
 * Friendly line under the first item. No hour count here: the home screen shows hours only on tap,
 * so nobody feels a deadline on day one.
 */
export function firstItemLine(priceCents: number, hourlyCents: number, sharePct: number): string {
  const perHour = wantsPerHourCents({ hourlyCents, sharePct });
  if (perHour > 0 && priceCents <= perHour * 8) return 'Nice pick. One good shift and it is yours.';
  return 'Nice pick. Every shift fills it up a little more.';
}
