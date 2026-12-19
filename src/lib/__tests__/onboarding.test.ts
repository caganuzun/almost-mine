import { checkItem, checkPay, checkShare, DEFAULT_SHARE, firstItemLine, shareLine, SHARE_CHOICES } from '../onboarding';
import { initialState, migrate, reducer } from '../reducer';
import type { Item } from '../types';

const shoes: Item = { id: 'shoes', name: 'Shoes', priceCents: 12000, createdAt: 0 };

describe('welcome checks', () => {
  it('defaults the share to 20% and offers it as a choice', () => {
    expect(DEFAULT_SHARE).toBe(20);
    expect(SHARE_CHOICES).toContain(20);
  });

  it('reads hourly pay', () => {
    expect(checkPay('18.50')).toEqual({ ok: true, value: 1850 });
    expect(checkPay('$20')).toEqual({ ok: true, value: 2000 });
    expect(checkPay('').ok).toBe(false);
    expect(checkPay('0').ok).toBe(false);
    expect(checkPay('abc').ok).toBe(false);
    expect(checkPay('5000').ok).toBe(false);
  });

  it('reads the share', () => {
    expect(checkShare('20')).toEqual({ ok: true, value: 20 });
    expect(checkShare('35%')).toEqual({ ok: true, value: 35 });
    expect(checkShare('100')).toEqual({ ok: true, value: 100 });
    expect(checkShare('0').ok).toBe(false);
    expect(checkShare('101').ok).toBe(false);
    expect(checkShare('').ok).toBe(false);
    expect(checkShare('lots').ok).toBe(false);
  });

  it('reads the first item', () => {
    expect(checkItem('  Shoes ', '120')).toEqual({ ok: true, value: { name: 'Shoes', priceCents: 12000 } });
    expect(checkItem('', '120').ok).toBe(false);
    expect(checkItem('Shoes', '').ok).toBe(false);
  });
});

describe('welcome copy', () => {
  it('shows what one hour adds', () => {
    expect(shareLine(2000, 20)).toBe('Every hour of work adds $4 to your wants.');
    expect(shareLine(1850, 20)).toBe('Every hour of work adds $3.70 to your wants.');
  });

  it('estimates the first item kindly', () => {
    // $120 at $4/hr is 30 hours: no hour count up front
    expect(firstItemLine(12000, 2000, 20)).toBe('Nice pick. Every shift fills it up a little more.');
    expect(firstItemLine(12000, 2000, 20)).not.toMatch(/\d/);
    // $30 at $4/hr fits in one 8 hour shift
    expect(firstItemLine(3000, 2000, 20)).toBe('Nice pick. One good shift and it is yours.');
  });

  it('never uses negative words', () => {
    const errs = [checkPay(''), checkShare(''), checkItem('', '')].map((c) => (c.ok ? '' : c.error));
    const all = [shareLine(2000, 20), firstItemLine(12000, 2000, 20), ...errs].join(' ');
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
