import type { ActiveShift, Allocation, Item, Settings, Shift } from './types';

const HOUR_MS = 3_600_000;

/**
 * Parse a user-typed dollar amount into cents. Returns null if invalid.
 * Takes "12", "12.5", "$1,200.99" and also comma decimals from other keyboards: "12,50", "1.200,50".
 */
export function parseDollars(input: string): number | null {
  // "$15/hr", "15 dollars" and "15 an hour" are fine too.
  let clean = input.replace(/[$\s]/g, '').replace(/(\/|per|an)?(h|hr|hour|dollars?|usd|bucks)\.?$/i, '');
  const comma = clean.lastIndexOf(',');
  const dot = clean.lastIndexOf('.');
  if (comma > -1 && dot > -1) {
    // Both used: the last one is the decimal mark.
    clean = comma > dot ? clean.replace(/\./g, '').replace(',', '.') : clean.replace(/,/g, '');
  } else if (comma > -1) {
    clean = /^\d{1,3}(,\d{3})+$/.test(clean) ? clean.replace(/,/g, '') : clean.replace(',', '.');
  } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(clean)) {
    // Nobody types tenths of a cent, so "1.200" is twelve hundred.
    clean = clean.replace(/\./g, '');
  }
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

/** Dollars only, rounded down, for places where cents are noise. Never shows more than there is. */
export function wholeDollars(cents: number): string {
  return formatMoney(Math.floor(cents / 100) * 100, { whole: true });
}

/** What an item has so far. Under $10 cents count: the first minutes of the first shift should show. */
export function gotMoney(cents: number): string {
  return cents < 1000 ? formatMoney(cents, { whole: true }) : wholeDollars(cents);
}

/** Cents per hour that go to wants. */
export function wantsPerHourCents(s: Pick<Settings, 'hourlyCents' | 'sharePct'>): number {
  return (s.hourlyCents * s.sharePct) / 100;
}

/** Cents earned for wants during a shift, floored to whole cents. */
export function shiftEarnedCents(shift: ActiveShift, now: number): number {
  // Nothing is earned after the planned end, even if the app was closed then.
  const end = shift.endsAt ? Math.min(now, shift.endsAt) : now;
  const ms = Math.max(0, end - shift.startedAt);
  return Math.floor((wantsPerHourCents(shift) * ms) / HOUR_MS);
}

/** The part of the tips that goes to wants, floored to whole cents. Same share as the pay. */
export function tipsToWants(tipsCents: number, sharePct: number): number {
  return Math.floor((Math.max(0, tipsCents) * sharePct) / 100);
}

/** Pay per hour with tips counted in, from the last shifts. Without it, tipped work looks endless. */
export function withTips(s: Settings, shifts: Shift[]): Settings {
  const recent = shifts.slice(-10);
  const tips = recent.reduce((sum, x) => sum + (x.tipsCents ?? 0), 0);
  const ms = recent.reduce((sum, x) => sum + (x.endedAt - x.startedAt), 0);
  // Under an hour in total is too little to say what an hour brings.
  if (tips <= 0 || ms < HOUR_MS) return s;
  return { ...s, hourlyCents: s.hourlyCents + Math.round((tips * HOUR_MS) / ms) };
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

/** Not rounded, for the picture: cents already move the color. */
export function exactPct(a: Pick<Allocation, 'gotCents' | 'priceCents'>): number {
  return a.priceCents > 0 ? (a.gotCents / a.priceCents) * 100 : 0;
}

/** Money left over once everything on the list is paid for. It waits for the next thing. */
export function spareCents(poolCents: number, items: Pick<Item, 'priceCents'>[]): number {
  return Math.max(0, poolCents - items.reduce((sum, it) => sum + it.priceCents, 0));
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
