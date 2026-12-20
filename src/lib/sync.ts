import type { AppState } from './types';

export type Remote = { state: AppState; changedAt: number } | null;

/** True when the app holds nothing worth keeping yet (fresh install, or before the welcome flow). */
export function isBlank(s: AppState): boolean {
  return (
    !s.onboarded &&
    s.items.length === 0 &&
    s.shifts.length === 0 &&
    s.spends.length === 0 &&
    s.skips.length === 0 &&
    s.purchases.length === 0 &&
    s.poolCents === 0 &&
    !s.activeShift
  );
}

/**
 * What to do right after sign-in (or app start with a saved session).
 * - Nothing in the cloud yet: upload this phone.
 * - This phone is blank, or was last used by another account: take the cloud copy.
 * - Both have data: the copy changed most recently wins.
 */
export function chooseOnSignIn(args: {
  local: AppState;
  localChangedAt: number;
  remote: Remote;
  /** Account this phone's data was last synced with, if any. */
  lastUserId: string | null;
  userId: string;
}): 'push' | 'pull' | 'none' {
  const { local, localChangedAt, remote, lastUserId, userId } = args;
  if (!remote) return isBlank(local) ? 'none' : 'push';
  if (isBlank(local)) return 'pull';
  if (lastUserId && lastUserId !== userId) return 'pull';
  if (remote.changedAt > localChangedAt) return 'pull';
  if (remote.changedAt < localChangedAt) return 'push';
  return 'none';
}

/** Friendly, short error text for the sign-in screen. Never blames the user. */
export function authErrorText(e: unknown): string {
  const msg = (e as { message?: string })?.message?.toLowerCase() ?? '';
  const code = (e as { code?: string })?.code ?? '';
  if (code === 'otp_expired' || msg.includes('expired') || msg.includes('invalid')) {
    return "That code didn't work. Try the newest one, or send a fresh code.";
  }
  if (code === 'over_email_send_rate_limit' || msg.includes('rate limit')) {
    return 'Lots of codes went out just now. Give it a minute and try again.';
  }
  if (code === 'email_address_not_authorized') {
    return "Email sign-in isn't open to everyone yet. Try Apple or Google.";
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return "Can't reach the internet right now. Try again in a bit.";
  }
  return 'Something got in the way. Try again in a bit.';
}

export function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}
