import { allocate } from '../money';
import { initialState, MAX_SHIFT_MINUTES, migrate, reducer, type Action } from '../reducer';
import { parseShiftLength, splitMinutes } from '../shiftLength';
import type { AppState, Item } from '../types';

const HOUR = 3_600_000;
const item = (id: string, priceCents: number): Item => ({ id, name: id, priceCents, createdAt: 0 });
const run = (actions: Action[], from: AppState = initialState) => actions.reduce(reducer, from);
const withItems = run([
  { type: 'addItem', item: item('shoes', 12000) },
  { type: 'addItem', item: item('ticket', 8500) },
  { type: 'addItem', item: item('book', 2000) },
]);

describe('I skipped it', () => {
  it('adds the price to the pool and keeps a record', () => {
    const s = run([{ type: 'logSkip', id: 'k', label: ' Coffee ', amountCents: 600, now: 9 }], withItems);
    expect(s.poolCents).toBe(600);
    expect(s.skips).toEqual([{ id: 'k', label: 'Coffee', amountCents: 600, at: 9 }]);
    expect(allocate(s.poolCents, s.items)[0].pct).toBe(5);
  });
  it('ignores zero amounts', () => {
    expect(run([{ type: 'logSkip', id: 'k', label: 'x', amountCents: 0, now: 1 }], withItems)).toBe(withItems);
  });
  it('old saved states get an empty skips list', () => {
    const old = { ...initialState } as Partial<AppState>;
    delete old.skips;
    expect(migrate(old).skips).toEqual([]);
  });
});

describe('past shift', () => {
  it('adds a finished shift at the current pay, ending now', () => {
    const s = run([{ type: 'logPastShift', minutes: 120, now: 10 * HOUR }], withItems);
    expect(s.poolCents).toBe(800);
    expect(s.shifts[0]).toMatchObject({ startedAt: 8 * HOUR, endedAt: 10 * HOUR, earnedCents: 800, sharePct: 20 });
  });
  it('rejects zero and over 24 hours', () => {
    expect(run([{ type: 'logPastShift', minutes: 0, now: HOUR }], withItems)).toBe(withItems);
    expect(run([{ type: 'logPastShift', minutes: MAX_SHIFT_MINUTES + 1, now: HOUR }], withItems)).toBe(withItems);
  });
});

describe('ending a shift', () => {
  it('can fix the length before saving', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'endShift', now: 20 * HOUR, minutes: 180 }], withItems);
    expect(s.shifts[0]).toMatchObject({ startedAt: 17 * HOUR, endedAt: 20 * HOUR, earnedCents: 1200 });
    expect(s.poolCents).toBe(1200);
  });
  it('uses the timer when no length is given', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'endShift', now: HOUR }], withItems);
    expect(s.poolCents).toBe(400);
  });
  it('can drop a timer started by mistake', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'discardShift' }], withItems);
    expect(s.activeShift).toBeNull();
    expect(s.shifts).toHaveLength(0);
    expect(s.poolCents).toBe(0);
  });
});

describe('fill this first', () => {
  it('moves an item to the top and keeps the rest in order', () => {
    const s = run([{ type: 'moveItemToTop', id: 'book' }], withItems);
    expect(s.items.map((i) => i.id)).toEqual(['book', 'shoes', 'ticket']);
  });
  it('does nothing for the first item or unknown ids', () => {
    expect(run([{ type: 'moveItemToTop', id: 'shoes' }], withItems)).toBe(withItems);
    expect(run([{ type: 'moveItemToTop', id: 'nope' }], withItems)).toBe(withItems);
  });
});

describe('erase all', () => {
  it('goes back to a fresh start', () => {
    const s = run([{ type: 'logSkip', id: 'k', label: 'x', amountCents: 600, now: 1 }, { type: 'reset' }], withItems);
    expect(s).toEqual(initialState);
    expect(s.onboarded).toBe(false);
  });
});

describe('shift length fields', () => {
  it.each([
    ['4', '0', 240],
    ['0', '45', 45],
    ['', '30', 30],
    ['24', '0', 1440],
  ])('%s h %s m -> %d', (h, m, total) => expect(parseShiftLength(h, m)).toEqual({ minutes: total }));
  it.each([
    ['0', '0'],
    ['1', '60'],
    ['25', '0'],
    ['a', '1'],
    ['1.5', '0'],
  ])('rejects %s h %s m', (h, m) => expect(parseShiftLength(h, m)).toHaveProperty('error'));
  it('splits minutes for the form', () => expect(splitMinutes(125)).toEqual({ hours: '2', mins: '5' }));
});
