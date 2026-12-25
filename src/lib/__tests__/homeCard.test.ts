import { readPlace } from '../browser';
import { pickHomeCard } from '../homeCard';
import { initialState } from '../reducer';
import type { AppState } from '../types';

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const BARE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const CHROME_IOS = BARE.replace('Mobile/', 'CriOS/140.0 Mobile/') + ' Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

describe('readPlace', () => {
  it('knows real phone browsers', () => {
    for (const ua of [SAFARI, CHROME_IOS]) expect(readPlace(ua, false)).toEqual({ phone: 'iphone', inApp: false, installed: false });
    expect(readPlace(ANDROID, false)).toEqual({ phone: 'android', inApp: false, installed: false });
    expect(readPlace('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36', false).phone).toBeNull();
  });
  it('knows the browsers inside other apps', () => {
    expect(readPlace(`${BARE} Instagram 400.0.0 (iPhone17,1)`, false).inApp).toBe(true);
    expect(readPlace(`${BARE} musical_ly_41.0.0 BytedanceWebview/d8a21c6`, false).inApp).toBe(true);
    expect(readPlace(BARE, false).inApp).toBe(true);
    expect(readPlace(ANDROID.replace('Pixel 9)', 'Pixel 9; wv)'), false).inApp).toBe(true);
  });
  it('does not take the Home Screen app, which also has no "Safari" in its name, for one of them', () => {
    expect(readPlace(BARE, true)).toEqual({ phone: 'iphone', inApp: false, installed: true });
  });
});

describe('pickHomeCard', () => {
  const worked: AppState = {
    ...initialState,
    onboarded: true,
    poolCents: 1000,
    shifts: [{ startedAt: 0, endedAt: 3_600_000, earnedCents: 1000, hourlyCents: 5000, sharePct: 20 }],
  };
  const web = readPlace(SAFARI, false);
  const pick = (o: Partial<Parameters<typeof pickHomeCard>[0]>) =>
    pickHomeCard({ state: worked, now: 9e6, signedIn: false, place: web, dismissed: [], ...o })?.kind ?? null;

  it('says nothing before the first shift or while working', () => {
    expect(pick({ state: { ...worked, shifts: [] } })).toBeNull();
    expect(pick({ state: { ...worked, activeShift: { startedAt: 1, hourlyCents: 1, sharePct: 20 } } })).toBeNull();
  });
  it('offers an account first, then the Home Screen, then asks for the pay day', () => {
    expect(pick({})).toBe('account');
    expect(pick({ signedIn: true })).toBe('homeScreen');
    expect(pick({ dismissed: ['account'] })).toBe('askPayday');
    expect(pick({ signedIn: true, dismissed: ['homeScreen'] })).toBe('askPayday');
    expect(pick({ dismissed: ['account'], state: { ...worked, payday: null } })).toBeNull();
  });
  it('does not send people to a sign-in that cannot work', () => {
    expect(pick({ place: readPlace(BARE, false) })).toBe('askPayday');
  });
  it('puts pay day before everything else', () => {
    expect(pick({ state: { ...worked, payday: { next: 0, everyDays: 14 } } })).toBe('putAside');
  });
});
