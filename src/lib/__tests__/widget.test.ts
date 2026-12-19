import { initialState } from '../reducer';
import type { AppState, Item } from '../types';
import { fillImageName, frameKey, grayHeight, toProps, widgetFrame, widgetTimeline } from '../widget';

const HOUR = 3_600_000;
const item = (id: string, priceCents: number, imageUri?: string): Item => ({ id, name: id, priceCents, imageUri, createdAt: 0 });
// $20/hr at 20% = $4 per hour to wants.
const base: AppState = { ...initialState, settings: { hourlyCents: 2000, sharePct: 20 }, onboarded: true };

describe('widgetFrame', () => {
  it('shows an empty state with no items', () => {
    const f = widgetFrame(base, 0);
    expect(f.empty).toBe(true);
    expect(f.itemId).toBeNull();
    expect(toProps(f, null).initial).toBe('+');
  });

  it('shows the first item and its percent', () => {
    const s = { ...base, poolCents: 3000, items: [item('shoes', 12000, 'file:///p/shoes.jpg'), item('ticket', 8500)] };
    const f = widgetFrame(s, 0);
    expect(f).toMatchObject({ empty: false, itemId: 'shoes', name: 'shoes', pct: 25, photoUri: 'file:///p/shoes.jpg' });
    expect(f.line.length).toBeGreaterThan(0);
  });

  it('counts the running shift', () => {
    const s = { ...base, items: [item('shoes', 12000)], activeShift: { startedAt: 0, hourlyCents: 2000, sharePct: 20 } };
    expect(widgetFrame(s, 3 * HOUR).pct).toBe(10); // $12 of $120
  });

  it('keeps the friendly spend line', () => {
    const s = { ...base, poolCents: 6000, items: [item('shoes', 12000)], lastSpendLabel: 'Pizza' };
    expect(widgetFrame(s, 0).line).toContain('Pizza');
  });
});

describe('widgetTimeline', () => {
  it('is a single frame without a shift', () => {
    const s = { ...base, items: [item('shoes', 12000)] };
    expect(widgetTimeline(s, 0)).toHaveLength(1);
  });

  it('adds hourly frames during a shift and stops at 100%', () => {
    const s = {
      ...base,
      poolCents: 10000,
      items: [item('shoes', 12000)],
      activeShift: { startedAt: 0, hourlyCents: 2000, sharePct: 20 },
    };
    const steps = widgetTimeline(s, 0, 8);
    expect(steps.map((x) => x.frame.pct)).toEqual([83, 86, 90, 93, 96, 100]);
    expect(steps[1].at).toBe(HOUR);
  });

  it('skips frames that look the same', () => {
    // $4/hr on a $10,000 item: under 1% per hour, so the floored percent stays 0 for a while.
    const s = { ...base, items: [item('car', 1_000_000)], activeShift: { startedAt: 0, hourlyCents: 2000, sharePct: 20 } };
    const steps = widgetTimeline(s, 0, 8);
    expect(steps).toHaveLength(1);
    expect(frameKey(steps[0].frame)).toContain('car');
  });

  it('gives no extra frames when hours is 0 (Android)', () => {
    const s = { ...base, items: [item('shoes', 12000)], activeShift: { startedAt: 0, hourlyCents: 2000, sharePct: 20 } };
    expect(widgetTimeline(s, 0, 0)).toHaveLength(1);
  });
});

describe('fill picture helpers', () => {
  it('names files by item and percent', () => {
    expect(fillImageName('abc-12', 42)).toBe('fill-abc-12-42.jpg');
    expect(fillImageName('a/b', 120)).toBe('fill-a_b-100.jpg');
  });

  it('computes where the gray part ends', () => {
    expect(grayHeight(600, 0)).toBe(600);
    expect(grayHeight(600, 25)).toBe(450);
    expect(grayHeight(600, 100)).toBe(0);
  });

  it('uses the first letter when there is no photo', () => {
    const s = { ...base, items: [item('shoes', 12000)] };
    expect(toProps(widgetFrame(s, 0), null)).toMatchObject({ initial: 'S', imageUri: null, pct: 0 });
  });
});
