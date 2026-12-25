import { initialState } from '../reducer';
import { authErrorText, chooseOnSignIn, isBlank, looksLikeEmail, mergeStates } from '../sync';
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
  it('keeps both lists when this phone never met the account', () => {
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 9, remote: { state: used, changedAt: 5 } })).toBe('merge');
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 5, remote: { state: initialState, changedAt: 9 } })).toBe('push');
  });
  it('lets the newest copy win', () => {
    const base = { userId: 'u1', lastUserId: 'u1' };
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 5, remote: { state: used, changedAt: 9 } })).toBe('pull');
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 9, remote: { state: used, changedAt: 5 } })).toBe('push');
    expect(chooseOnSignIn({ ...base, local: used, localChangedAt: 5, remote: { state: used, changedAt: 5 } })).toBe('none');
  });
});

describe('mergeStates', () => {
  const item = (id: string) => ({ id, name: id, priceCents: 1000, createdAt: 1 });
  const shift = { hourlyCents: 2000, sharePct: 20 };
  it('adds this phone after the account and loses nothing', () => {
    const cloud: AppState = { ...used, items: [item('old')], poolCents: 500, asideCents: 300, settings: { hourlyCents: 1500, sharePct: 30 } };
    const here: AppState = { ...used, items: [item('new')], poolCents: 200, activeShift: { ...shift, startedAt: 5 }, payday: { next: 1, everyDays: 7 } };
    const m = mergeStates(cloud, here, 10);
    expect(m.items.map((i) => i.id)).toEqual(['old', 'new']);
    expect([m.poolCents, m.asideCents, m.settings.sharePct]).toEqual([700, 300, 30]);
    expect(m.activeShift?.startedAt).toBe(5);
    expect(m.payday?.everyDays).toBe(7);
  });
  it('saves a planned shift the account still had running', () => {
    const cloud: AppState = { ...used, poolCents: 0, activeShift: { ...shift, startedAt: 0, endsAt: 3_600_000 } };
    const m = mergeStates(cloud, { ...used, poolCents: 0, activeShift: { ...shift, startedAt: 9e6 } }, 1e7);
    expect(m.shifts.map((s) => s.earnedCents)).toEqual([400]);
    expect([m.poolCents, m.activeShift?.startedAt]).toEqual([400, 9e6]);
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
