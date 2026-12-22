import { feedbackMailto, SUPPORT_EMAIL } from '../appInfo';
import { buildExport } from '../exportData';
import { FAQ, PRIVACY, TERMS } from '../legal';
import { spareCents } from '../money';
import { FREE_FEATURES, PLUS_FEATURES, PLUS_ON_SALE, PLUS_PRICE } from '../plus';
import { initialState } from '../reducer';
import type { AppState } from '../types';

const t0 = Date.UTC(2026, 11, 20, 15, 0);

function sample(): AppState {
  return {
    ...initialState,
    onboarded: true,
    settings: { hourlyCents: 2000, sharePct: 20 },
    poolCents: 1234,
    items: [
      { id: 'a', name: 'Sneakers', priceCents: 12000, imageUri: 'file:///x/item-photos/a.jpg', link: 'https://shop.example/a', createdAt: t0 },
    ],
    shifts: [{ startedAt: t0 - 3_600_000, endedAt: t0, hourlyCents: 2000, sharePct: 20, earnedCents: 400 }],
    spends: [{ id: 's', label: 'Pizza', amountCents: 1550, at: t0 }],
    skips: [{ id: 'k', label: 'Coffee', amountCents: 500, at: t0 }],
    purchases: [{ item: { id: 'b', name: 'Cap', priceCents: 2500, createdAt: t0 }, at: t0 }],
  };
}

describe('buildExport', () => {
  it('writes dollars and dates a person can read, and leaves out phone file paths', () => {
    const file = buildExport(sample(), t0);
    expect(file.name).toBe('almost-mine-2026-12-20.json');
    const data = JSON.parse(file.json);
    expect(data.settings).toEqual({ hourlyPay: 20, sharePercent: 20 });
    expect(data.setAsideForWants).toBe(12.34);
    expect(data.list[0]).toMatchObject({ name: 'Sneakers', price: 120, hasPhoto: true, link: 'https://shop.example/a' });
    expect(data.shifts[0]).toMatchObject({ toWants: 4, endedAt: '2026-12-20T15:00:00.000Z' });
    expect(data.spends[0]).toMatchObject({ label: 'Pizza', amount: 15.5 });
    expect(data.skips[0].amount).toBe(5);
    expect(data.bought[0]).toMatchObject({ name: 'Cap', price: 25, hasPhoto: false });
    expect(file.json).not.toContain('file://');
  });

  it('works for a fresh install', () => {
    const data = JSON.parse(buildExport(initialState, t0).json);
    expect(data.list).toEqual([]);
    expect(data.shiftRunning).toBeNull();
  });
});

describe('legal and help copy', () => {
  const all = [...PRIVACY, ...TERMS, ...FAQ];

  it('has a title and body for every section, with unique titles per page', () => {
    for (const s of all) {
      expect(s.title.trim()).not.toBe('');
      expect(s.body.trim().length).toBeGreaterThan(20);
    }
    for (const page of [PRIVACY, TERMS, FAQ]) {
      expect(new Set(page.map((s) => s.title)).size).toBe(page.length);
    }
  });

  it('keeps the app voice: no scolding words', () => {
    const text = all.map((s) => s.body).join(' ').toLowerCase();
    for (const word of ['waste', 'overspent', 'over budget', 'you failed', 'too late']) {
      expect(text).not.toContain(word);
    }
  });

  it('says the data stays on the phone and that we are not a bank', () => {
    expect(PRIVACY.map((s) => s.body).join(' ')).toMatch(/on your phone/);
    expect(TERMS.map((s) => s.body).join(' ')).toMatch(/not a bank/);
    expect(PRIVACY.map((s) => s.body).join(' ')).toContain(SUPPORT_EMAIL);
  });
});

describe('plus', () => {
  it('shows the price up front and does not sell before purchases exist', () => {
    expect(PLUS_PRICE).toBe('$4.99');
    expect(PLUS_ON_SALE).toBe(false);
    expect(FREE_FEATURES.length).toBeGreaterThan(0);
    expect(PLUS_FEATURES).toContain('As many things as you want');
  });
});

describe('spare money', () => {
  it('is what is left after the whole list is paid for', () => {
    expect(spareCents(13200, [{ priceCents: 12000 }])).toBe(1200);
    expect(spareCents(13200, [{ priceCents: 12000 }, { priceCents: 5000 }])).toBe(0);
    expect(spareCents(-500, [])).toBe(0);
  });
});

describe('feedbackMailto', () => {
  it('fills in the subject and the app version', () => {
    const url = feedbackMailto('help@example.com', '1.2.3', 'ios');
    expect(url.startsWith('mailto:help@example.com?subject=Almost%20Mine%20feedback&body=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Almost Mine 1.2.3 (ios)');
  });
});
