import { dayLabel, formatDuration, groupByDay, historyEntries, monthLine, monthTotals } from '../history';
import type { AppState, Item } from '../types';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const item: Item = {
  id: 'shoe',
  name: 'Sneakers',
  priceCents: 12000,
  createdAt: 0,
};

const state: Pick<AppState, 'shifts' | 'spends' | 'purchases' | 'activeShift'> = {
  shifts: [
    {
      startedAt: at(18, 9),
      endedAt: at(18, 17),
      hourlyCents: 2000,
      sharePct: 20,
      earnedCents: 3200,
    },
    {
      startedAt: at(19, 9),
      endedAt: at(19, 12, 30),
      hourlyCents: 2000,
      sharePct: 20,
      earnedCents: 1400,
    },
  ],
  spends: [{ id: 's1', label: 'Pizza', amountCents: 1500, at: at(19, 13) }],
  purchases: [{ item, at: at(17, 10) }],
  activeShift: null,
};

describe('historyEntries', () => {
  it('lists everything newest first', () => {
    const e = historyEntries(state);
    expect(e.map((x) => x.kind)).toEqual(['spend', 'shift', 'shift', 'purchase']);
  });

  it('adds a running shift with its live amount', () => {
    const live = {
      ...state,
      activeShift: { startedAt: at(19, 14), hourlyCents: 2000, sharePct: 20 },
    };
    const e = historyEntries(live, { now: at(19, 15), earnedCents: 400 });
    expect(e[0]).toMatchObject({
      kind: 'shift',
      endedAt: null,
      earnedCents: 400,
    });
  });

  it('skips a running shift without live data', () => {
    const live = {
      ...state,
      activeShift: { startedAt: at(19, 14), hourlyCents: 2000, sharePct: 20 },
    };
    expect(historyEntries(live)).toHaveLength(4);
  });

  it('gives unique keys', () => {
    const twice = {
      ...state,
      purchases: [...state.purchases, ...state.purchases],
    };
    const keys = historyEntries(twice).map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('groupByDay', () => {
  it('groups by local day keeping order', () => {
    const days = groupByDay(historyEntries(state));
    expect(days.map((d) => d.entries.length)).toEqual([2, 1, 1]);
    expect(days[0].dayStart).toBe(at(19, 0));
  });
});

describe('dayLabel', () => {
  const now = at(19, 18);
  it('says Today and Yesterday', () => {
    expect(dayLabel(at(19, 0), now)).toBe('Today');
    expect(dayLabel(at(18, 0), now)).toBe('Yesterday');
  });
  it('uses a short date otherwise', () => expect(dayLabel(at(15, 0), now)).toMatch(/Dec 15/));
  it('adds the year for older entries', () => expect(dayLabel(new Date(2025, 0, 3).getTime(), now)).toMatch(/2025/));
});

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [45 * 60_000, '45m'],
    [3 * 3_600_000, '3h'],
    [3.5 * 3_600_000, '3h 30m'],
  ])('%d ms -> %s', (ms, text) => expect(formatDuration(ms)).toBe(text));
});

describe('monthTotals', () => {
  it('sums the current month only', () => {
    const old = {
      ...state,
      shifts: [
        ...state.shifts,
        {
          startedAt: at(1, 9) - 40 * 86_400_000,
          endedAt: at(1, 10) - 40 * 86_400_000,
          hourlyCents: 2000,
          sharePct: 20,
          earnedCents: 400,
        },
      ],
    };
    const t = monthTotals(historyEntries(old), at(19, 18));
    expect(t).toEqual({
      workedMs: 11.5 * 3_600_000,
      earnedCents: 4600,
      spentCents: 1500,
      skippedCents: 0,
      bought: 1,
    });
  });
});

describe('monthLine', () => {
  const base = { workedMs: 0, earnedCents: 0, spentCents: 0, skippedCents: 0, bought: 0 };
  it('celebrates purchases first', () => expect(monthLine({ ...base, bought: 2, earnedCents: 100 })).toMatch(/2 things/));
  it('mentions earnings', () => expect(monthLine({ ...base, earnedCents: 4600 })).toMatch(/\$46\.00/));
  it('mentions skipped things', () => expect(monthLine({ ...base, skippedCents: 600 })).toMatch(/Skipping things sent \$6\.00/));
  it('lists skips as plus entries', () => {
    const e = historyEntries({ shifts: [], spends: [], purchases: [], skips: [{ id: 'a', label: 'Coffee', amountCents: 600, at: 5 }] });
    expect(e).toEqual([
      { kind: 'skip', key: 'skip-a', removal: { type: 'removeSkip', id: 'a' }, at: 5, label: 'Coffee', amountCents: 600 },
    ]);
    expect(monthTotals(e, 5).skippedCents).toBe(600);
  });
  it('stays upbeat with only spends', () => expect(monthLine({ ...base, spentCents: 900 })).toMatch(/Fresh month/));
  it('never uses guilt words', () => {
    for (const t of [base, { ...base, spentCents: 1 }, { ...base, earnedCents: 1 }, { ...base, bought: 1 }]) {
      expect(monthLine(t)).not.toMatch(/waste|late|over budget|behind/i);
    }
  });
});
