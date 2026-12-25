import type { AppState, Payday } from './types';

// The list only does the math; the money sits in the user's own account. On pay day we say how much
// of it to really put aside, and remember what they said is done. Pure functions, local days.

/** Moves by calendar days, so a clock change never shifts the day. */
export function addDays(day: number, days: number): number {
  const d = new Date(day);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** First pay day after `now`. */
export function nextPayday(p: Payday, now: number): number {
  let day = p.next;
  while (day <= now) day = addDays(day, p.everyDays);
  return day;
}

/** On the list but not really put aside yet. A running shift is not paid, so it doesn't count. */
export function toPutAside(state: AppState): number {
  return Math.max(0, state.poolCents - (state.asideCents ?? 0));
}

/**
 * The latest pay day the user hasn't answered, and how much to put aside for it.
 * Work and savings from after that day wait for the next one. Less than $1 is not worth asking.
 */
export function paydayDue(state: AppState, now: number): { cents: number } | null {
  const p = state.payday;
  if (!p || now < p.next || (p.snoozedUntil && now < p.snoozedUntil)) return null;
  const dayAfter = addDays(addDays(nextPayday(p, now), -p.everyDays), 1);
  const later =
    state.shifts.reduce((sum, s) => sum + (s.endedAt >= dayAfter ? s.earnedCents : 0), 0) +
    state.skips.reduce((sum, s) => sum + (s.at >= dayAfter && !s.had ? s.amountCents : 0), 0);
  const cents = toPutAside(state) - later;
  return cents >= 100 ? { cents } : null;
}

/** The next 14 days, today first, to pick a pay day from. */
export function dayChoices(today: number): { day: number; weekday: string; date: string }[] {
  return Array.from({ length: 14 }, (_, i) => {
    const day = addDays(today, i);
    const d = new Date(day);
    return { day, weekday: d.toLocaleDateString('en-US', { weekday: 'short' }), date: String(d.getDate()) };
  });
}

export function paydayLabel(p: Payday, now: number): string {
  const day = now < addDays(p.next, 1) ? p.next : nextPayday(p, now);
  return new Date(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
