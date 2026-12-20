import { initialState } from '../reducer';
import { authErrorText, chooseOnSignIn, isBlank, looksLikeEmail } from '../sync';
import type { AppState } from '../types';

const used: AppState = { ...initialState, onboarded: true, poolCents: 500 };

describe('isBlank', () => {
  it('is true for a fresh app and false once used', () => {
    expect(isBlank(initialState)).toBe(true);
    expect(isBlank(used)).toBe(false);
  });
});

describe('chooseOnSignIn', () => {
  const base = { userId: 'u1', lastUserId: null as string | null };
  it('uploads this phone when the cloud is empty', () => {
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 1, remote: null })).toBe('push');
  });
  it('does nothing when both are empty', () => {
    expect(chooseOnSignIn({ ...base, local: initialState, localChangedAt: 0, remote: null })).toBe('none');
  });
  it('takes the cloud copy on a fresh phone', () => {
    expect(chooseOnSignIn({ ...base, local: initialState, localChangedAt: 99, remote: { state: used, changedAt: 1 } })).toBe('pull');
  });
  it('takes the cloud copy when the phone was used by another account', () => {
    expect(
      chooseOnSignIn({ ...base, lastUserId: 'u2', local: used, localChangedAt: 99, remote: { state: used, changedAt: 1 } }),
    ).toBe('pull');
  });
  it('lets the newest copy win', () => {
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 5, remote: { state: used, changedAt: 9 } })).toBe('pull');
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 9, remote: { state: used, changedAt: 5 } })).toBe('push');
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 5, remote: { state: used, changedAt: 5 } })).toBe('none');
  });
});

describe('helpers', () => {
  it('checks emails loosely', () => {
    expect(looksLikeEmail(' sam@mail.com ')).toBe(true);
    expect(looksLikeEmail('sam@mail')).toBe(false);
  });
  it('keeps error text friendly', () => {
    expect(authErrorText({ code: 'otp_expired' })).toMatch(/code/);
    expect(authErrorText(new Error('Network request failed'))).toMatch(/internet/);
    expect(authErrorText(null)).toMatch(/Try again/);
  });
});
