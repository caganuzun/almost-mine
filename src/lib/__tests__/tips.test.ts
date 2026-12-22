import { hoursLeft, parseDollars, withTips } from '../money';
import { checkPay } from '../onboarding';
import { initialState, reducer } from '../reducer';
import type { AppState } from '../types';

const H = 3_600_000;
const base: AppState = { ...initialState, onboarded: true, settings: { hourlyCents: 213, sharePct: 20 } };

describe('tips', () => {
  it('adds the share of the tips when a shift ends', () => {
    let s = reducer(base, { type: 'startShift', now: 0 });
    s = reducer(s, { type: 'endShift', now: 8 * H, tipsCents: 9000 });
    expect(s.shifts[0]).toMatchObject({ earnedCents: 340 + 1800, tipsCents: 9000 });
    expect(s.poolCents).toBe(2140);
  });

  it('adds, corrects and clears tips on a saved shift', () => {
    let s = reducer(base, { type: 'logPastShift', minutes: 480, now: 8 * H });
    const set = (tipsCents: number) => reducer(s, { type: 'setTips', index: 0, startedAt: 0, tipsCents, now: 9 * H });
    s = set(5000);
    expect(s.poolCents).toBe(1340);
    s = set(2000);
    expect(s.poolCents).toBe(740);
    s = set(0);
    expect(s.poolCents).toBe(340);
    expect(s.shifts[0]).not.toHaveProperty('tipsCents');
  });

  it('ignores tips for a shift that is not there', () => {
    expect(reducer(base, { type: 'setTips', index: 0, startedAt: 5, tipsCents: 100, now: 0 })).toBe(base);
  });

  it('takes the tips back when the shift is deleted', () => {
    let s = reducer(base, { type: 'logPastShift', minutes: 480, now: 8 * H, tipsCents: 5000 });
    s = reducer(s, { type: 'removeShift', index: 0, startedAt: 0, now: 9 * H });
    expect(s.poolCents).toBe(0);
  });

  it('counts tips in the hours still to go', () => {
    const s = reducer(base, { type: 'logPastShift', minutes: 600, now: 10 * H, tipsCents: 15000 });
    expect(hoursLeft(12000, s.settings)).toBe(282);
    expect(hoursLeft(12000, withTips(s.settings, s.shifts))).toBe(36);
    expect(withTips(base.settings, [])).toBe(base.settings);
  });
});

describe('amounts people type by mistake', () => {
  it('reads "1.200" as twelve hundred', () => {
    expect(parseDollars('1.200')).toBe(120000);
    expect(parseDollars('0.500')).toBeNull();
  });

  it('turns monthly and yearly pay into an hourly hint', () => {
    expect(checkPay('2400')).toEqual({ ok: false, error: 'Is that for a month? Then one hour is about $13.85. Type that.' });
    expect(checkPay('40000')).toEqual({ ok: false, error: 'Is that for a year? Then one hour is about $19.23. Type that.' });
  });
});
