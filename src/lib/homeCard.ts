import { paydayDue } from './payday';
import type { AppState } from './types';
import type { Place } from './browser';

export type HomeCard = { kind: 'putAside'; cents: number } | { kind: 'account' } | { kind: 'homeScreen' } | { kind: 'askPayday' };

/** At most one card on the home screen, and none while working. Money first, then not losing it. */
export function pickHomeCard(opts: {
  state: AppState;
  now: number;
  signedIn: boolean;
  place: Place;
  dismissed: readonly string[];
}): HomeCard | null {
  const { state, now, signedIn, place, dismissed } = opts;
  if (state.activeShift) return null;
  const due = paydayDue(state, now);
  if (due) return { kind: 'putAside', cents: due.cents };
  if (state.shifts.length === 0) return null;
  // Sign-in does not work inside other apps' browsers; there the first screen says to leave.
  if (!signedIn && !place.inApp && !dismissed.includes('account')) return { kind: 'account' };
  // Only with an account: the Home Screen app starts empty and the account fills it.
  if (signedIn && place.phone && !place.inApp && !place.installed && !dismissed.includes('homeScreen')) return { kind: 'homeScreen' };
  if (state.payday === undefined) return { kind: 'askPayday' };
  return null;
}
