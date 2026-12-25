// Pure planning for on-device notifications. No server: everything is scheduled locally
// while a shift runs, because the moment an item is paid for is predictable from the pay rate.

import { CELEBRATE_LINE } from './celebrate';
import { formatMoney, wantsPerHourCents } from './money';
import { addDays, toPutAside } from './payday';
import type { AppState, Shift } from './types';

const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;

/** How many "It's all yours!" alerts to line up ahead during one shift. */
export const MAX_DONE_ALERTS = 3;

export type PlannedNotification = {
  /** Stable id so rescheduling replaces instead of duplicating. */
  id: string;
  at: number;
  title: string;
  body: string;
  kind: 'done' | 'shiftWrap' | 'payday';
  itemId?: string;
};

/**
 * Times at which items in the list become fully paid during the running shift.
 * Mirrors allocate(): money fills the first item, then flows to the next.
 */
export function plannedDoneAlerts(state: AppState, now: number): PlannedNotification[] {
  const shift = state.activeShift;
  if (!shift) return [];
  const perHour = wantsPerHourCents(shift);
  if (!(perHour > 0)) return [];

  const out: PlannedNotification[] = [];
  let cumulative = 0;
  for (const item of state.items) {
    cumulative += item.priceCents;
    const missing = cumulative - state.poolCents;
    if (missing <= 0) continue; // already paid before this shift
    // shiftEarnedCents floors, so wait until the floored amount reaches the price.
    const at = shift.startedAt + Math.ceil((missing * HOUR_MS) / perHour);
    if (at <= now) continue; // the app is open and already celebrating this one
    if (shift.endsAt && at > shift.endsAt) break; // the shift stops before this one fills
    out.push({
      id: `done-${item.id}`,
      at,
      title: CELEBRATE_LINE,
      body: `${item.name} is fully paid for. Go get it.`,
      kind: 'done',
      itemId: item.id,
    });
    if (out.length >= MAX_DONE_ALERTS) break;
  }
  return out;
}

/** Typical shift length: median of the last few real shifts. Null until there are at least 2. */
export function usualShiftMs(shifts: Shift[]): number | null {
  const lengths = shifts
    .slice(-7)
    .map((s) => s.endedAt - s.startedAt)
    .filter((ms) => ms >= 30 * MIN_MS && ms <= 16 * HOUR_MS)
    .sort((a, b) => a - b);
  if (lengths.length < 2) return null;
  const mid = Math.floor(lengths.length / 2);
  const median = lengths.length % 2 ? lengths[mid] : (lengths[mid - 1] + lengths[mid]) / 2;
  return Math.round(median / (5 * MIN_MS)) * 5 * MIN_MS; // a round time feels less robotic
}

/**
 * A short, upbeat note around when this shift usually ends. It also helps people
 * who forget to tap "Clock out". No day counts, no guilt.
 */
export function plannedShiftWrap(state: AppState, now: number): PlannedNotification | null {
  const shift = state.activeShift;
  if (!shift) return null;
  const next = state.items[0]?.name;
  // A planned shift stops by itself: say so at that moment.
  if (shift.endsAt) {
    if (shift.endsAt <= now) return null;
    const earned = Math.floor((wantsPerHourCents(shift) * (shift.endsAt - shift.startedAt)) / HOUR_MS);
    if (earned <= 0) return null;
    return { id: 'shift-wrap', at: shift.endsAt, title: 'Shift done. Nice work.', body: shiftDoneLine(formatMoney(earned), next), kind: 'shiftWrap' };
  }
  const usual = usualShiftMs(state.shifts);
  if (!usual) return null;
  const at = shift.startedAt + usual;
  if (at <= now) return null;
  const earned = Math.floor((wantsPerHourCents(shift) * usual) / HOUR_MS);
  if (earned <= 0) return null;
  return {
    id: 'shift-wrap',
    at,
    title: 'Nice shift.',
    body: shiftWrapLine(formatMoney(earned), next),
    kind: 'shiftWrap',
  };
}

export function shiftWrapLine(earned: string, nextName: string | undefined): string {
  return nextName
    ? `+${earned} is heading to your ${nextName}. Tap Clock out when you're done.`
    : `+${earned} is heading to your wants. Tap Clock out when you're done.`;
}

export function shiftDoneLine(earned: string, nextName: string | undefined): string {
  return `+${earned} went to your ${nextName ?? 'wants'}. We stopped the timer for you.`;
}

/** Pay day reminders come at this local hour. */
export const PAYDAY_HOUR = 10;

/** One reminder on the next pay day, naming the thing the money is for. */
export function plannedPayday(state: AppState, now: number): PlannedNotification | null {
  const p = state.payday;
  const cents = toPutAside(state);
  if (!p || cents < 100) return null;
  let day = p.next;
  let at = atHour(day, PAYDAY_HOUR);
  while (at <= now) {
    day = addDays(day, p.everyDays);
    at = atHour(day, PAYDAY_HOUR);
  }
  return { id: 'payday', at, title: 'Payday!', body: `Put ${formatMoney(cents)} aside for ${state.items[0]?.name ?? 'your next want'}.`, kind: 'payday' };
}

function atHour(day: number, hour: number): number {
  const d = new Date(day);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

export function planNotifications(state: AppState, now: number): PlannedNotification[] {
  const wrap = plannedShiftWrap(state, now);
  const payday = plannedPayday(state, now);
  return [...plannedDoneAlerts(state, now), ...(wrap ? [wrap] : []), ...(payday ? [payday] : [])];
}

/** A cheap fingerprint so the device schedule is only touched when the plan really changes. */
export function planKey(plan: PlannedNotification[]): string {
  return plan.map((p) => `${p.id}@${p.at}:${p.body}`).join('|');
}

/** Show the gentle "want a heads-up?" card only once there is something to look forward to. */
export function shouldOfferNotifications(opts: {
  permission: 'granted' | 'denied' | 'undetermined' | 'unsupported';
  dismissed: boolean;
  onShift: boolean;
  hasItem: boolean;
}): boolean {
  return opts.permission === 'undetermined' && !opts.dismissed && opts.onShift && opts.hasItem;
}
