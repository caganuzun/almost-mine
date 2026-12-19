import { allocate, shiftEarnedCents } from '../money';
import {
  MAX_DONE_ALERTS,
  planKey,
  planNotifications,
  plannedDoneAlerts,
  plannedShiftWrap,
  shouldOfferNotifications,
  usualShiftMs,
} from '../notify';
import { initialState } from '../reducer';
import type { AppState, Item, Shift } from '../types';

const H = 3_600_000;
const T0 = Date.UTC(2026, 11, 19, 9);

const item = (id: string, dollars: number): Item => ({ id, name: id, priceCents: dollars * 100, createdAt: 0 });
const shift = (start: number, hours: number): Shift => ({
  startedAt: start,
  endedAt: start + hours * H,
  hourlyCents: 2000,
  sharePct: 20,
  earnedCents: 0,
});

function onShift(over: Partial<AppState> = {}): AppState {
  return {
    ...initialState,
    onboarded: true,
    items: [item('Shoes', 120), item('Hat', 20)],
    activeShift: { startedAt: T0, hourlyCents: 2000, sharePct: 20 }, // $4/hr to wants
    ...over,
  };
}

describe('plannedDoneAlerts', () => {
  it('is empty when no shift runs', () => {
    expect(plannedDoneAlerts({ ...onShift(), activeShift: null }, T0)).toEqual([]);
  });

  it('lines up each item at the moment it is paid, in list order', () => {
    const plan = plannedDoneAlerts(onShift({ poolCents: 10_000 }), T0);
    // $20 missing on Shoes at $4/hr = 5h; Hat needs another $20 = 10h
    expect(plan.map((p) => [p.itemId, (p.at - T0) / H])).toEqual([
      ['Shoes', 5],
      ['Hat', 10],
    ]);
    expect(plan[0].title).toBe("It's all yours!");
    expect(plan[0].body).toContain('Shoes');
  });

  it('matches allocate() exactly at the scheduled time', () => {
    const s = onShift({ poolCents: 1234, settings: { hourlyCents: 1737, sharePct: 17 } });
    s.activeShift = { startedAt: T0, hourlyCents: 1737, sharePct: 17 };
    const [first] = plannedDoneAlerts(s, T0);
    const at = (t: number) => allocate(s.poolCents + shiftEarnedCents(s.activeShift!, t), s.items)[0].pct;
    expect(at(first.at)).toBe(100);
    expect(at(first.at - 1)).toBeLessThan(100);
  });

  it('skips items already paid and moments already passed', () => {
    const plan = plannedDoneAlerts(onShift({ poolCents: 12_000 }), T0 + 2 * H);
    expect(plan.map((p) => p.itemId)).toEqual(['Hat']);
  });

  it('caps how many it schedules', () => {
    const items = Array.from({ length: 10 }, (_, i) => item(`i${i}`, 5));
    expect(plannedDoneAlerts(onShift({ items }), T0)).toHaveLength(MAX_DONE_ALERTS);
  });

  it('does nothing at a zero rate', () => {
    expect(plannedDoneAlerts(onShift({ activeShift: { startedAt: T0, hourlyCents: 0, sharePct: 20 } }), T0)).toEqual([]);
  });
});

describe('usualShiftMs', () => {
  it('needs at least two real shifts', () => {
    expect(usualShiftMs([])).toBeNull();
    expect(usualShiftMs([shift(0, 8)])).toBeNull();
  });
  it('uses the median and ignores blips', () => {
    expect(usualShiftMs([shift(0, 4), shift(0, 6), shift(0, 0.1), shift(0, 8)])).toBe(6 * H);
    expect(usualShiftMs([shift(0, 4), shift(0, 6)])).toBe(5 * H);
  });
});

describe('plannedShiftWrap', () => {
  it('fires around the usual end with what that shift will add', () => {
    const wrap = plannedShiftWrap(onShift({ shifts: [shift(0, 5), shift(0, 5)] }), T0);
    expect(wrap?.at).toBe(T0 + 5 * H);
    expect(wrap?.body).toBe("+$20.00 is heading to your Shoes. Tap End shift when you're done.");
  });
  it('stays quiet without history or once that time has passed', () => {
    expect(plannedShiftWrap(onShift(), T0)).toBeNull();
    expect(plannedShiftWrap(onShift({ shifts: [shift(0, 5), shift(0, 5)] }), T0 + 6 * H)).toBeNull();
  });
  it('never nags or counts days', () => {
    const wrap = plannedShiftWrap(onShift({ items: [], shifts: [shift(0, 5), shift(0, 5)] }), T0)!;
    expect(`${wrap.title} ${wrap.body}`).not.toMatch(/late|wasted|budget|day/i);
  });
});

describe('planNotifications / planKey', () => {
  it('changes key when a spend changes the moment', () => {
    const a = planKey(planNotifications(onShift({ poolCents: 10_000 }), T0));
    const b = planKey(planNotifications(onShift({ poolCents: 9_000 }), T0));
    expect(a).not.toBe(b);
  });
});

describe('shouldOfferNotifications', () => {
  const base = { permission: 'undetermined' as const, dismissed: false, onShift: true, hasItem: true };
  it('offers on a shift with something to fill', () => expect(shouldOfferNotifications(base)).toBe(true));
  it('waits for the right moment and respects a no', () => {
    expect(shouldOfferNotifications({ ...base, onShift: false })).toBe(false);
    expect(shouldOfferNotifications({ ...base, hasItem: false })).toBe(false);
    expect(shouldOfferNotifications({ ...base, dismissed: true })).toBe(false);
    expect(shouldOfferNotifications({ ...base, permission: 'granted' })).toBe(false);
  });
});
