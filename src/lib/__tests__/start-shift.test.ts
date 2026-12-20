import { shiftEarnedCents } from '../money';
import { planNotifications } from '../notify';
import { addNeedsPlus } from '../plus';
import { initialState, reducer } from '../reducer';
import type { AppState } from '../types';

const H = 3_600_000;
const base: AppState = { ...initialState, onboarded: true, settings: { hourlyCents: 2000, sharePct: 20 } };

describe('start shift with a plan', () => {
  it('keeps the pay and sets the end time', () => {
    const s = reducer(base, { type: 'startShift', now: 0, hourlyCents: 2000, minutes: 240 });
    expect(s.activeShift).toEqual({ startedAt: 0, hourlyCents: 2000, sharePct: 20, endsAt: 4 * H });
    expect(s.settings.shiftMinutes).toBe(240);
  });

  it('saves a changed pay for next time', () => {
    const s = reducer(base, { type: 'startShift', now: 0, hourlyCents: 2500, minutes: 60 });
    expect(s.settings.hourlyCents).toBe(2500);
    expect(s.activeShift?.hourlyCents).toBe(2500);
  });

  it('still starts without a plan (old callers)', () => {
    const s = reducer(base, { type: 'startShift', now: 0 });
    expect(s.activeShift?.endsAt).toBeUndefined();
  });

  it('earns nothing after the planned end', () => {
    const shift = { startedAt: 0, hourlyCents: 2000, sharePct: 20, endsAt: 2 * H };
    expect(shiftEarnedCents(shift, 5 * H)).toBe(800);
  });

  it('ending late stops the shift at the planned time', () => {
    const s1 = reducer(base, { type: 'startShift', now: 0, minutes: 120 });
    const s2 = reducer(s1, { type: 'endShift', now: 9 * H });
    expect(s2.activeShift).toBeNull();
    expect(s2.shifts[0]).toEqual({ startedAt: 0, hourlyCents: 2000, sharePct: 20, endedAt: 2 * H, earnedCents: 800 });
    expect(s2.poolCents).toBe(800);
  });

  it('ending early keeps the real time', () => {
    const s1 = reducer(base, { type: 'startShift', now: 0, minutes: 120 });
    const s2 = reducer(s1, { type: 'endShift', now: H });
    expect(s2.shifts[0].endedAt).toBe(H);
    expect(s2.poolCents).toBe(400);
  });

  it('pay change mid-shift keeps the planned end', () => {
    const s1 = reducer(base, { type: 'startShift', now: 0, minutes: 120 });
    const s2 = reducer(s1, { type: 'updateSettings', settings: { hourlyCents: 3000 }, now: H });
    expect(s2.activeShift?.endsAt).toBe(2 * H);
    expect(s2.poolCents).toBe(400);
  });

  it('plans a "shift done" note at the end time', () => {
    const s1 = reducer(base, { type: 'startShift', now: 0, minutes: 120 });
    const wrap = planNotifications(s1, 0).find((p) => p.kind === 'shiftWrap');
    expect(wrap?.at).toBe(2 * H);
    expect(wrap?.body).toContain('+$8.00');
  });

  it('skips "all yours" alerts after the shift ends', () => {
    const withItem = { ...base, items: [{ id: 'a', name: 'Shoes', priceCents: 10_000, createdAt: 0 }] };
    const s1 = reducer(withItem, { type: 'startShift', now: 0, minutes: 120 });
    expect(planNotifications(s1, 0).filter((p) => p.kind === 'done')).toHaveLength(0);
  });
});

describe('Plus gate on adding', () => {
  it('first item is free, the second asks for Plus', () => {
    expect(addNeedsPlus(0)).toBe(false);
    expect(addNeedsPlus(1)).toBe(true);
  });
});
