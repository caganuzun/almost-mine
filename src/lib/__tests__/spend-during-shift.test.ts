import { allocate, shiftEarnedCents } from '../money';
import { initialState, reducer, type Action } from '../reducer';
import { formatTimer } from '../shiftLength';
import { MONEY_KINDS, symbolForLabel } from '../symbols';
import type { AppState } from '../types';

const HOUR = 3_600_000;
const run = (actions: Action[], from: AppState = initialState) => actions.reduce(reducer, from);
const shoes = { id: 'a', name: 'Shoes', priceCents: 12000, createdAt: 0 };
// $15 an hour at 20% is $3 an hour for the list.
const base: AppState = { ...initialState, settings: { hourlyCents: 1500, sharePct: 20 }, items: [shoes] };
const got = (s: AppState, now: number) =>
  allocate(s.poolCents + (s.activeShift ? shiftEarnedCents(s.activeShift, now) : 0), s.items)[0]?.gotCents;

describe('spending while a shift runs', () => {
  const spent = run([{ type: 'startShift', now: 0 }, { type: 'logSpend', id: 's', label: 'Pizza', amountCents: 500, now: 4 * HOUR }], base);

  it('lowers the live progress and stays lowered after the shift', () => {
    expect(got(spent, 4 * HOUR)).toBe(700);
    const ended = reducer(spent, { type: 'endShift', now: 5 * HOUR });
    expect(ended.poolCents).toBe(1000);
  });

  it('never goes below zero, now or later', () => {
    const big = run([{ type: 'startShift', now: 0 }, { type: 'logSpend', id: 's', label: 'Rent', amountCents: 90000, now: 4 * HOUR }], base);
    expect(got(big, 4 * HOUR)).toBe(0);
    expect(got(big, 5 * HOUR)).toBe(300);
    expect(reducer(big, { type: 'endShift', now: 5 * HOUR }).poolCents).toBe(300);
    expect(reducer(big, { type: 'discardShift' }).poolCents).toBe(0);
    expect(reducer(big, { type: 'endShift', now: 5 * HOUR, minutes: 60 }).poolCents).toBe(0);
  });

  it('does not count live money twice when something is bought mid-shift', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'markBought', id: 'a', now: 4 * HOUR }], { ...base, poolCents: 10800 });
    expect(reducer(s, { type: 'endShift', now: 4 * HOUR }).poolCents).toBe(0);
  });
});

describe('deleting a wrong entry', () => {
  it('gives back only what a spend really took', () => {
    const s = run([{ type: 'logSpend', id: 's', label: 'Rent', amountCents: 90000, now: 1 }], { ...base, poolCents: 5600 });
    expect(s.poolCents).toBe(0);
    const undone = reducer(s, { type: 'removeSpend', id: 's' });
    expect(undone.poolCents).toBe(5600);
    expect(undone.spends).toEqual([]);
  });

  it('takes a wrong saving or shift back out', () => {
    const s = run(
      [
        { type: 'logSkip', id: 'k', label: '', amountCents: 3000000, now: 1 },
        { type: 'logPastShift', minutes: 60, now: HOUR },
      ],
      { ...base, poolCents: 5600 },
    );
    const a = reducer(s, { type: 'removeSkip', id: 'k', now: HOUR });
    expect(a.poolCents).toBe(5900);
    const b = reducer(a, { type: 'removeShift', index: 0, startedAt: a.shifts[0].startedAt, now: HOUR });
    expect(b.poolCents).toBe(5600);
    expect(b.shifts).toEqual([]);
  });

  it('does not create money when the shift behind a spend was dropped or shortened', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'logSpend', id: 's', label: 'Pizza', amountCents: 500, now: 4 * HOUR }], base);
    const dropped = run([{ type: 'discardShift' }, { type: 'removeSpend', id: 's' }], s);
    expect(dropped.poolCents).toBe(0);
    // One hour earns $3, all of it spent; deleting the $5 spend gives that $3 back.
    const shortened = run([{ type: 'endShift', now: 4 * HOUR, minutes: 60 }, { type: 'removeSpend', id: 's' }], s);
    expect(shortened.poolCents).toBe(300);
  });

  it('gives back no more than was ever there for a spend from an older version', () => {
    const shift = { startedAt: 0, endedAt: HOUR, hourlyCents: 1500, sharePct: 20, earnedCents: 5600 };
    const old = { ...base, shifts: [shift], spends: [{ id: 's', label: 'Rent', amountCents: 90000, at: 2 * HOUR }] };
    expect(reducer(old, { type: 'removeSpend', id: 's' }).poolCents).toBe(5600);
  });

  it('ignores entries that are not there', () => {
    expect(reducer(base, { type: 'removeSpend', id: 'x' })).toBe(base);
    expect(reducer(base, { type: 'removeSkip', id: 'x', now: 0 })).toBe(base);
    expect(reducer(base, { type: 'removeShift', index: 0, startedAt: 5, now: 0 })).toBe(base);
  });
});

describe('small helpers', () => {
  it('formats the running clock', () => {
    expect([0, 7_000, 750_000, 3_725_000].map(formatTimer)).toEqual(['0:00', '0:07', '12:30', '1:02:05']);
  });
  it('finds the picture for a label', () => {
    for (const k of MONEY_KINDS) expect(symbolForLabel(k.label, 'spend')).toBe(k.symbol);
    expect(symbolForLabel('Haircut', 'spend')).toBe('spend');
  });
});
