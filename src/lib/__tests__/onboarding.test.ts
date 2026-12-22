import { checkItem, checkPay, coinsForShare, DEFAULT_SHARE, shareInCoins } from '../onboarding';
import { initialState, migrate, reducer } from '../reducer';
import type { Item } from '../types';

const shoes: Item = { id: 'shoes', name: 'Shoes', priceCents: 12000, createdAt: 0 };

describe('welcome checks', () => {
  it('defaults the share to 20%', () => {
    expect(DEFAULT_SHARE).toBe(20);
  });

  it('reads hourly pay', () => {
    expect(checkPay('18.50')).toEqual({ ok: true, value: 1850 });
    expect(checkPay('$20')).toEqual({ ok: true, value: 2000 });
    expect(checkPay('').ok).toBe(false);
    expect(checkPay('0').ok).toBe(false);
    expect(checkPay('abc').ok).toBe(false);
    expect(checkPay('5000').ok).toBe(false);
  });

  it('reads the first item', () => {
    expect(checkItem('  Shoes ', '120')).toEqual({ ok: true, value: { name: 'Shoes', priceCents: 12000 } });
    expect(checkItem('', '120').ok).toBe(false);
    expect(checkItem('Shoes', '').ok).toBe(false);
  });
});

describe('welcome copy', () => {
  it('shows the share as coins, not percent', () => {
    expect(shareInCoins(20)).toBe('$2 of every $10');
    expect(shareInCoins(25)).toBe('$2.50 of every $10');
    expect(shareInCoins(100)).toBe('$10 of every $10');
  });

  it('always lights between one and ten coins', () => {
    expect(coinsForShare(1)).toBe(1);
    expect(coinsForShare(20)).toBe(2);
    expect(coinsForShare(100)).toBe(10);
  });

  it('never uses negative words', () => {
    const errs = [checkPay(''), checkItem('', '')].map((c) => (c.ok ? '' : c.error));
    const all = [shareInCoins(20), ...errs].join(' ');
    expect(all).not.toMatch(/late|waste|over budget|behind|fail/i);
  });
});

describe('completeOnboarding', () => {
  it('saves pay, share and the first item', () => {
    const s = reducer(initialState, {
      type: 'completeOnboarding',
      settings: { hourlyCents: 1850, sharePct: 25 },
      item: shoes,
      now: 0,
    });
    expect(s.onboarded).toBe(true);
    expect(s.settings).toEqual({ hourlyCents: 1850, sharePct: 25 });
    expect(s.items).toEqual([shoes]);
  });

  it('can finish without an item', () => {
    const s = reducer(initialState, {
      type: 'completeOnboarding',
      settings: { hourlyCents: 2000, sharePct: 20 },
      item: null,
      now: 0,
    });
    expect(s.onboarded).toBe(true);
    expect(s.items).toEqual([]);
  });

  it('ignores bad pay or share', () => {
    const bad = [
      { hourlyCents: 0, sharePct: 20 },
      { hourlyCents: 2000, sharePct: 0 },
      { hourlyCents: 2000, sharePct: 101 },
    ];
    for (const settings of bad) {
      expect(reducer(initialState, { type: 'completeOnboarding', settings, item: shoes, now: 0 })).toBe(initialState);
    }
  });

  it('skips an invalid item but still finishes', () => {
    const s = reducer(initialState, {
      type: 'completeOnboarding',
      settings: { hourlyCents: 2000, sharePct: 20 },
      item: { ...shoes, priceCents: 0 },
      now: 0,
    });
    expect(s.onboarded).toBe(true);
    expect(s.items).toEqual([]);
  });
});

describe('migrate', () => {
  it('sends a brand new install to the welcome flow', () => {
    expect(initialState.onboarded).toBe(false);
    expect(migrate({}).onboarded).toBe(false);
  });

  it('lets people who already use the app skip it', () => {
    const { onboarded: _, ...old } = { ...initialState, items: [shoes] };
    expect(migrate(old).onboarded).toBe(true);
  });

  it('keeps a saved flag as is', () => {
    expect(migrate({ ...initialState, onboarded: true }).onboarded).toBe(true);
    expect(migrate({ ...initialState, items: [shoes], onboarded: false }).onboarded).toBe(false);
  });
});
