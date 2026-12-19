// Words for the shareable "I worked N hours for this." card shown when an item is fully paid for.
import { wantsPerHourCents } from './money';
import type { Settings } from './types';

export const SHARE_BRAND = 'Almost Mine';
export const SHARE_TAGLINE = 'Every shift got me closer.';

/** Card size in points; the saved image is 1080x1920 (9:16, story size). */
export const CARD_W = 360;
export const CARD_H = 640;
export const CARD_EXPORT = { width: 1080, height: 1920 };

/**
 * Work hours that paid for the item at the current pay and share.
 * Returns 0 for "under an hour" and null when pay is not set.
 */
export function workHoursFor(priceCents: number, s: Pick<Settings, 'hourlyCents' | 'sharePct'>): number | null {
  const perHour = wantsPerHourCents(s);
  if (!(perHour > 0) || !(priceCents > 0)) return null;
  const hours = priceCents / perHour;
  return hours < 1 ? 0 : Math.round(hours);
}

export function shareHeadline(hours: number | null): string {
  if (hours === null) return "It's all mine.";
  if (hours === 0) return 'I worked under an hour for this.';
  if (hours === 1) return 'I worked 1 hour for this.';
  return `I worked ${hours.toLocaleString('en-US')} hours for this.`;
}
