import { dayChoices, nextPayday, paydayDue, toPutAside } from '../payday';
import { initialState, reducer } from '../reducer';
import { plannedPayday } from '../notify';
import type { AppState, Item, Shift } from '../types';

const day = (d: number, h = 0) => new Date(2026, 11, d, h).getTime();
const shoes: Item = { id: 'a', name: 'Shoes', priceCents: 12000, createdAt: 1 };
const shift = (endedAt: number, earnedCents: number): Shift => ({ startedAt: endedAt - 3_600_000, endedAt, earnedCents, hourlyCents: 2000, sharePct: 20 });

const base: AppState = {
  ...initialState,
  onboarded: true,
  items: [shoes],
  poolCents: 5000,
  shifts: [shift(day(8, 17), 5000)],
  payday: { next: day(11), everyDays: 14 },
};

describe('pay day', () => {
  it('asks from the day itself, not before', () => {
    expect(paydayDue(base, day(10, 23))).toBeNull();
    expect(paydayDue(base, day(11, 0))).toEqual({ cents: 5000 });
  });

  it('leaves out work done after the pay day', () => {
    const s = { ...base, poolCents: 7000, shifts: [...base.shifts, shift(day(12, 17), 2000)] };
    expect(paydayDue(s, day(13))).toEqual({ cents: 5000 });
    // It counts at the next one.
    expect(paydayDue(s, day(25))).toEqual({ cents: 7000 });
  });

  it('stays quiet for less than a dollar, without an answer, or after "no"', () => {
    expect(paydayDue({ ...base, poolCents: 99 }, day(11))).toBeNull();
    expect(paydayDue({ ...base, payday: undefined }, day(11))).toBeNull();
    expect(paydayDue({ ...base, payday: null }, day(11))).toBeNull();
  });

  it('"I did it" counts the money as put aside and waits for the next pay day', () => {
    const s = reducer(base, { type: 'paydayDone', now: day(11, 12) });
    expect(s.asideCents).toBe(5000);
    expect(s.payday).toEqual({ next: day(25), everyDays: 14 });
    expect(toPutAside(s)).toBe(0);
    expect(s.poolCents).toBe(5000);
    expect(reducer(s, { type: 'paydayDone', now: day(11, 13) })).toEqual(s);
  });

  it('"Later" asks again the next day', () => {
    const s = reducer(base, { type: 'paydayLater', now: day(11, 12) });
    expect(paydayDue(s, day(11, 20))).toBeNull();
    expect(paydayDue(s, day(12))).toEqual({ cents: 5000 });
  });

  it('spending, deleting and buying never leave more put aside than there is', () => {
    const done = reducer(base, { type: 'paydayDone', now: day(11) });
    expect(reducer(done, { type: 'logSpend', id: 's', label: 'Food', amountCents: 2000, now: day(12) }).asideCents).toBe(3000);
    const rich = { ...done, poolCents: 15000, asideCents: 13000 };
    const bought = reducer(rich, { type: 'markBought', id: 'a', now: day(12) });
    expect([bought.poolCents, bought.asideCents]).toEqual([3000, 1000]);
  });

  it('walks calendar days, also when the clocks change', () => {
    const from = new Date(2026, 9, 20).getTime();
    expect(nextPayday({ next: from, everyDays: 14 }, from)).toBe(new Date(2026, 10, 3).getTime());
    expect(dayChoices(day(25)).map((d) => d.date)).toEqual(['25', '26', '27', '28', '29', '30', '31', '1', '2', '3', '4', '5', '6', '7']);
  });

  it('plans one phone reminder at 10, naming the thing', () => {
    expect(plannedPayday(base, day(9))).toMatchObject({ at: day(11, 10), body: 'Put $50.00 aside for Shoes.' });
    expect(plannedPayday(base, day(11, 11))?.at).toBe(day(25, 10));
    expect(plannedPayday({ ...base, asideCents: 5000 }, day(9))).toBeNull();
  });
});

describe('money you already had', () => {
  const fresh = { ...initialState, onboarded: true };
  const added = reducer(fresh, { type: 'addItem', item: shoes, haveCents: 2000 });

  it('fills the new thing and is already put aside', () => {
    expect([added.poolCents, added.asideCents]).toEqual([2000, 2000]);
    expect(added.skips[0]).toMatchObject({ amountCents: 2000, had: true });
    expect(toPutAside(added)).toBe(0);
  });

  it('comes off again when its history line is deleted, and only it', () => {
    const more = { ...added, poolCents: 5000 };
    const s = reducer(more, { type: 'removeSkip', id: 'had-a', now: 5 });
    expect([s.poolCents, s.asideCents]).toEqual([3000, 0]);
  });

  it('works from the welcome flow, and does nothing without a thing', () => {
    const settings = { hourlyCents: 1800, sharePct: 20 };
    expect(reducer(initialState, { type: 'completeOnboarding', settings, item: shoes, haveCents: 500, now: 1 }).poolCents).toBe(500);
    expect(reducer(initialState, { type: 'completeOnboarding', settings, item: null, haveCents: 500, now: 1 }).poolCents).toBe(0);
  });
});
