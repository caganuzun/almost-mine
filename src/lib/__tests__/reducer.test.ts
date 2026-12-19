import { allocate } from '../money';
import { initialState, reducer, type Action } from '../reducer';
import type { AppState, Item } from '../types';

const HOUR = 3_600_000;
const item = (id: string, priceCents: number): Item => ({ id, name: id, priceCents, createdAt: 0 });
const run = (actions: Action[], from: AppState = initialState) => actions.reduce(reducer, from);
const withItems = run([
  { type: 'addItem', item: item('shoes', 12000) },
  { type: 'addItem', item: item('ticket', 8500) },
]);

describe('defaults', () => {
  it('starts with 20% share', () => expect(initialState.settings.sharePct).toBe(20));
});

describe('shift', () => {
  it('adds earnings to the pool when the shift ends', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'endShift', now: 2 * HOUR }], withItems);
    expect(s.activeShift).toBeNull();
    expect(s.poolCents).toBe(800);
    expect(s.shifts).toHaveLength(1);
    expect(s.shifts[0].earnedCents).toBe(800);
  });

  it('ignores a second start and an end without start', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'startShift', now: HOUR }]);
    expect(s.activeShift?.startedAt).toBe(0);
    expect(run([{ type: 'endShift', now: HOUR }])).toEqual(initialState);
  });

  it('banks old-rate earnings when pay changes mid shift', () => {
    const s = run([
      { type: 'startShift', now: 0 },
      { type: 'updateSettings', settings: { hourlyCents: 3000 }, now: HOUR },
      { type: 'endShift', now: 2 * HOUR },
    ]);
    // 1h at $20*20% = $4, then 1h at $30*20% = $6
    expect(s.poolCents).toBe(1000);
  });
});

describe('spend', () => {
  it('lowers progress honestly and remembers the label', () => {
    const s = run([{ type: 'startShift', now: 0 }, { type: 'endShift', now: 10 * HOUR }, { type: 'logSpend', id: 'a', label: 'Pizza', amountCents: 1500, now: 1 }], withItems);
    expect(s.poolCents).toBe(2500);
    expect(s.lastSpendLabel).toBe('Pizza');
    expect(s.spends).toHaveLength(1);
  });

  it('never goes below zero', () => {
    const s = run([{ type: 'logSpend', id: 'a', label: '', amountCents: 999, now: 1 }]);
    expect(s.poolCents).toBe(0);
    expect(s.lastSpendLabel).toBe('That');
  });

  it('ignores zero or negative amounts', () => {
    expect(run([{ type: 'logSpend', id: 'a', label: 'x', amountCents: 0, now: 1 }])).toEqual(initialState);
  });

  it('clears the spend line on the next shift', () => {
    const s = run([{ type: 'logSpend', id: 'a', label: 'Pizza', amountCents: 1, now: 1 }, { type: 'startShift', now: 2 }]);
    expect(s.lastSpendLabel).toBeNull();
  });
});

describe('queue', () => {
  it('rejects items without name or price', () => {
    expect(run([{ type: 'addItem', item: item(' ', 100) }]).items).toHaveLength(0);
    expect(run([{ type: 'addItem', item: item('x', 0) }]).items).toHaveLength(0);
  });

  it('moves items and money follows the new order', () => {
    const s = run([{ type: 'moveItem', id: 'ticket', delta: -1 }], { ...withItems, poolCents: 8500 });
    expect(s.items.map((i) => i.id)).toEqual(['ticket', 'shoes']);
    expect(allocate(s.poolCents, s.items)[0].pct).toBe(100);
  });

  it('ignores moves past the ends', () => {
    expect(run([{ type: 'moveItem', id: 'shoes', delta: -1 }], withItems)).toBe(withItems);
    expect(run([{ type: 'moveItem', id: 'ticket', delta: 1 }], withItems)).toBe(withItems);
  });

  it('removes a bought item and its price from the pool', () => {
    const s = run([{ type: 'markBought', id: 'shoes', now: 5 }], { ...withItems, poolCents: 15000 });
    expect(s.items.map((i) => i.id)).toEqual(['ticket']);
    expect(s.poolCents).toBe(3000);
    expect(s.purchases[0].item.id).toBe('shoes');
  });
});

describe('edit and remove', () => {
  it('updates name, price, link and photo in place', () => {
    const s = run(
      [{ type: 'updateItem', id: 'ticket', changes: { name: ' Concert ', priceCents: 9000, link: 'https://x.com', imageUri: 'p.jpg' } }],
      withItems,
    );
    expect(s.items.map((i) => i.id)).toEqual(['shoes', 'ticket']);
    expect(s.items[1]).toMatchObject({ name: 'Concert', priceCents: 9000, link: 'https://x.com', imageUri: 'p.jpg', createdAt: 0 });
  });

  it('clears the link when it is emptied', () => {
    const linked = run([{ type: 'updateItem', id: 'shoes', changes: { link: 'https://x.com' } }], withItems);
    const s = run([{ type: 'updateItem', id: 'shoes', changes: { link: undefined } }], linked);
    expect('link' in s.items[0]).toBe(false);
  });

  it('rejects bad edits and unknown ids', () => {
    expect(run([{ type: 'updateItem', id: 'shoes', changes: { name: '  ' } }], withItems)).toBe(withItems);
    expect(run([{ type: 'updateItem', id: 'shoes', changes: { priceCents: 0 } }], withItems)).toBe(withItems);
    expect(run([{ type: 'updateItem', id: 'nope', changes: { name: 'x' } }], withItems)).toBe(withItems);
  });

  it('a lower price can finish the item', () => {
    const s = run([{ type: 'updateItem', id: 'shoes', changes: { priceCents: 5000 } }], { ...withItems, poolCents: 6000 });
    const a = allocate(s.poolCents, s.items);
    expect(a[0].pct).toBe(100);
    expect(a[1].gotCents).toBe(1000);
  });

  it('removing keeps saved money, which moves to the next item', () => {
    const s = run([{ type: 'removeItem', id: 'shoes' }], { ...withItems, poolCents: 4000 });
    expect(s.items.map((i) => i.id)).toEqual(['ticket']);
    expect(s.poolCents).toBe(4000);
    expect(allocate(s.poolCents, s.items)[0].gotCents).toBe(4000);
  });
});

describe('settings', () => {
  it('rejects bad values', () => {
    expect(run([{ type: 'updateSettings', settings: { sharePct: 0 }, now: 0 }]).settings.sharePct).toBe(20);
    expect(run([{ type: 'updateSettings', settings: { sharePct: 101 }, now: 0 }]).settings.sharePct).toBe(20);
    expect(run([{ type: 'updateSettings', settings: { hourlyCents: 0 }, now: 0 }]).settings.hourlyCents).toBe(2000);
  });
});
