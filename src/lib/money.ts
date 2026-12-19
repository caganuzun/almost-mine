import type { ActiveShift, Allocation, Item, Settings } from './types';

const HOUR_MS = 3_600_000;

/** Parse a user-typed dollar amount ("12", "12.5", "$1,200.99") into cents. Returns null if invalid. */
export function parseDollars(input: string): number | null {
  const clean = input.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(clean) && !/^\.\d{1,2}$/.test(clean)) return null;
  const cents = Math.round(parseFloat(clean) * 100);
  return Number.isFinite(cents) ? cents : null;
}

export function formatMoney(cents: number, opts: { whole?: boolean } = {}): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  if (opts.whole && abs % 100 === 0) return `${sign}$${(abs / 100).toLocaleString('en-US')}`;
  return `${sign}$${(abs / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Cents per hour that go to wants. */
export function wantsPerHourCents(s: Pick<Settings, 'hourlyCents' | 'sharePct'>): number {
  return (s.hourlyCents * s.sharePct) / 100;
}

/** Cents earned for wants during a shift, floored to whole cents. */
export function shiftEarnedCents(shift: ActiveShift, now: number): number {
  const ms = Math.max(0, now - shift.startedAt);
  return Math.floor((wantsPerHourCents(shift) * ms) / HOUR_MS);
}

/**
 * Fill items in order: money goes to the first item until it is paid,
 * then the rest flows to the next one.
 */
export function allocate(poolCents: number, items: Item[]): Allocation[] {
  let left = Math.max(0, poolCents);
  return items.map((it) => {
    const gotCents = Math.max(0, Math.min(it.priceCents, left));
    left -= gotCents;
    const pct = it.priceCents > 0 ? Math.min(100, Math.floor((gotCents / it.priceCents) * 100)) : 100;
    return { ...it, gotCents, pct };
  });
}

/** Work hours still needed for the remaining amount, rounded up. Null if pay is not set. */
export function hoursLeft(remainingCents: number, s: Pick<Settings, 'hourlyCents' | 'sharePct'>): number | null {
  const perHour = wantsPerHourCents(s);
  if (perHour <= 0) return null;
  return Math.ceil(Math.max(0, remainingCents) / perHour);
}

/** Start of the local day for a timestamp. */
export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
