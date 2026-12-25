import { shownPct } from '../celebrate';
import { allocate, formatMoney, hoursLeft, parseDollars, shiftEarnedCents, wantsPerHourCents, exactPct, gotMoney } from '../money';
import type { Item } from '../types';

const item = (id: string, priceCents: number): Item => ({ id, name: id, priceCents, createdAt: 0 });

describe('parseDollars', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['4.50', 450],
    ['$1,200.99', 120099],
    ['.5', 50],
    ['12,50', 1250],
    ['4,5', 450],
    ['1,200', 120000],
    ['1.200,50', 120050],
    ['1,200.50', 120050],
    ['1.200.000', 120000000],
    // Three decimals are never cents, so one dot reads as thousands.
    ['1.234', 123400],
    ['$15/hr', 1500],
    ['15 dollars', 1500],
    ['18.50 an hour', 1850],
  ])('%s -> %d cents', (input, cents) => expect(parseDollars(input)).toBe(cents));

  it.each(['', 'abc', '-5', '1.2.3', '12,345,6', '1,2,3'])('rejects %p', (input) => expect(parseDollars(input)).toBeNull());
});

describe('formatMoney', () => {
  it('formats cents', () => expect(formatMoney(1234)).toBe('$12.34'));
  it('drops cents for whole prices when asked', () => expect(formatMoney(12000, { whole: true })).toBe('$120'));
  it('keeps cents when not whole', () => expect(formatMoney(12050, { whole: true })).toBe('$120.50'));
});

describe('earning', () => {
  // Spec example: $20/hr, 20% to wants -> $4 per hour of work.
  it('gives $4/hr at $20 and 20%', () => expect(wantsPerHourCents({ hourlyCents: 2000, sharePct: 20 })).toBe(400));

  it('counts a live shift', () => {
    const shift = { startedAt: 0, hourlyCents: 2000, sharePct: 20 };
    expect(shiftEarnedCents(shift, 3_600_000)).toBe(400);
    expect(shiftEarnedCents(shift, 1_800_000)).toBe(200);
    expect(shiftEarnedCents(shift, -5)).toBe(0);
  });

  it('120 dollar shoes need 30 hours at $4/hr', () =>
    expect(hoursLeft(12000, { hourlyCents: 2000, sharePct: 20 })).toBe(30));
  it('rounds hours up', () => expect(hoursLeft(401, { hourlyCents: 2000, sharePct: 20 })).toBe(2));
});

describe('allocate', () => {
  const items = [item('shoes', 12000), item('ticket', 8500), item('phones', 19900)];

  it('fills the first item first', () => {
    const a = allocate(6000, items);
    expect(a.map((x) => x.gotCents)).toEqual([6000, 0, 0]);
    expect(a[0].pct).toBe(50);
  });

  it('flows leftover money to the next item', () => {
    const a = allocate(15000, items);
    expect(a.map((x) => x.gotCents)).toEqual([12000, 3000, 0]);
    expect(a.map((x) => x.pct)).toEqual([100, 35, 0]);
  });

  it('floors percent so it never says 100 early', () => {
    expect(allocate(11999, items)[0].pct).toBe(99);
  });

  it('handles empty pool and empty list', () => {
    expect(allocate(-50, items)[0].gotCents).toBe(0);
    expect(allocate(5000, [])).toEqual([]);
  });
});

describe('the first minutes', () => {
  it('show cents under $10 and whole dollars after', () => {
    expect([0, 90, 999, 1000, 2880].map(gotMoney)).toEqual(['$0', '$0.90', '$9.99', '$10', '$28']);
  });
  it('move the picture and its label', () => {
    expect(exactPct({ gotCents: 90, priceCents: 12000 })).toBeCloseTo(0.75);
    expect([0, 0.75, 1, 12.9, 100].map(shownPct)).toEqual(['0%', '0.7%', '1%', '12%', '100%']);
  });
});
