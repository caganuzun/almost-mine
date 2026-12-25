import { formatMoney } from './money';
import type { ActiveShift, AppState } from './types';

// History of shifts, spends and things bought. Pure functions so the screen stays thin
// and a monthly summary can be built on the same data later.

/** What to dispatch to delete an entry. Purchases and the running shift have none. */
export type Removal = { type: 'removeSpend' | 'removeSkip'; id: string } | { type: 'removeShift'; index: number; startedAt: number };

export type HistoryEntry = { removal?: Removal } & (
  | {
      kind: 'shift';
      key: string;
      at: number;
      startedAt: number;
      endedAt: number | null;
      earnedCents: number;
      hourlyCents: number;
      sharePct: number;
      tipsCents?: number;
    }
  | {
      kind: 'spend';
      key: string;
      at: number;
      label: string;
      amountCents: number;
    }
  | {
      kind: 'skip';
      key: string;
      at: number;
      label: string;
      amountCents: number;
      /** Money they already had, not something they skipped. */
      had?: true;
    }
  | {
      kind: 'purchase';
      key: string;
      at: number;
      name: string;
      priceCents: number;
    }
);

export type HistoryDay = { dayStart: number; entries: HistoryEntry[] };

export type MonthTotals = {
  workedMs: number;
  /** Money that went to wants from shifts. */
  earnedCents: number;
  /** Spends the user logged. */
  spentCents: number;
  /** Things the user skipped on purpose; their price went to the list. */
  skippedCents: number;
  bought: number;
};

type Source = Pick<AppState, 'shifts' | 'spends' | 'purchases'> & {
  skips?: AppState['skips'];
  activeShift?: ActiveShift | null;
};

/** All entries, newest first. A running shift is included with its live amount. */
export function historyEntries(state: Source, live?: { now: number; earnedCents: number }): HistoryEntry[] {
  const out: HistoryEntry[] = [];
  state.shifts.forEach((s, i) =>
    out.push({
      kind: 'shift',
      key: `shift-${s.startedAt}-${i}`,
      removal: { type: 'removeShift', index: i, startedAt: s.startedAt },
      at: s.endedAt,
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      earnedCents: s.earnedCents,
      tipsCents: s.tipsCents,
      hourlyCents: s.hourlyCents,
      sharePct: s.sharePct,
    }),
  );
  if (state.activeShift && live) {
    const s = state.activeShift;
    out.push({
      kind: 'shift',
      key: 'shift-live',
      at: live.now,
      startedAt: s.startedAt,
      endedAt: null,
      earnedCents: live.earnedCents,
      hourlyCents: s.hourlyCents,
      sharePct: s.sharePct,
    });
  }
  for (const s of state.spends)
    out.push({
      kind: 'spend',
      key: `spend-${s.id}`,
      removal: { type: 'removeSpend', id: s.id },
      at: s.at,
      label: s.label,
      amountCents: s.amountCents,
    });
  for (const s of state.skips ?? [])
    out.push({ kind: 'skip', key: `skip-${s.id}`, removal: { type: 'removeSkip', id: s.id }, at: s.at, label: s.label, amountCents: s.amountCents, had: s.had });
  state.purchases.forEach((p, i) =>
    out.push({
      kind: 'purchase',
      key: `buy-${p.item.id}-${i}`,
      at: p.at,
      name: p.item.name,
      priceCents: p.item.priceCents,
    }),
  );
  return out.sort((a, b) => b.at - a.at);
}

function dayStart(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Group newest-first entries by local day. */
export function groupByDay(entries: HistoryEntry[]): HistoryDay[] {
  const days: HistoryDay[] = [];
  for (const e of entries) {
    const start = dayStart(e.at);
    const last = days[days.length - 1];
    if (last && last.dayStart === start) last.entries.push(e);
    else days.push({ dayStart: start, entries: [e] });
  }
  return days;
}

/** "Today", "Yesterday", or a short date like "Mon, Dec 15" (year added when not this year). */
export function dayLabel(dayStartTs: number, now: number): string {
  const today = dayStart(now);
  if (dayStartTs === today) return 'Today';
  const y = new Date(today);
  y.setDate(y.getDate() - 1);
  if (dayStartTs === y.getTime()) return 'Yesterday';
  const d = new Date(dayStartTs);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** "3h 20m", "45m", "0m". */
export function formatDuration(ms: number): string {
  const mins = Math.floor(Math.max(0, ms) / 60_000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Totals for the local calendar month that contains `now`. */
export function monthTotals(entries: HistoryEntry[], now: number): MonthTotals {
  const n = new Date(now);
  const from = new Date(n.getFullYear(), n.getMonth(), 1).getTime();
  const to = new Date(n.getFullYear(), n.getMonth() + 1, 1).getTime();
  const t: MonthTotals = {
    workedMs: 0,
    earnedCents: 0,
    spentCents: 0,
    skippedCents: 0,
    bought: 0,
  };
  for (const e of entries) {
    if (e.at < from || e.at >= to) continue;
    if (e.kind === 'shift') {
      t.workedMs += (e.endedAt ?? e.at) - e.startedAt;
      t.earnedCents += e.earnedCents;
    } else if (e.kind === 'spend') t.spentCents += e.amountCents;
    else if (e.kind === 'skip') t.skippedCents += e.had ? 0 : e.amountCents;
    else t.bought += 1;
  }
  return t;
}

export function monthName(now: number): string {
  return new Date(now).toLocaleDateString('en-US', { month: 'long' });
}

/** Friendly one-liner for the month. Always looks at what went right. */
export function monthLine(t: MonthTotals): string {
  if (t.bought > 0)
    return t.bought === 1
      ? 'One thing on your list is already yours this month.'
      : `${t.bought} things on your list became yours this month.`;
  if (t.earnedCents > 0 && t.skippedCents > 0)
    return `Your shifts sent ${formatMoney(t.earnedCents)} toward your list, and skipping things added ${formatMoney(t.skippedCents)}.`;
  if (t.skippedCents > 0) return `Skipping things sent ${formatMoney(t.skippedCents)} toward your list. Nice.`;
  if (t.earnedCents > 0) return `Your shifts sent ${formatMoney(t.earnedCents)} toward your list. Nice.`;
  if (t.spentCents > 0) return 'Fresh month, fresh start. One shift gets things moving.';
  return 'Nothing here yet. Your first shift will show up here.';
}

/** Short text under a shift row, like "9:00 AM – 5:00 PM · 8h". */
export function shiftDetail(e: Extract<HistoryEntry, { kind: 'shift' }>, now: number): string {
  const end = e.endedAt ?? now;
  const range = e.endedAt === null ? `Since ${formatClock(e.startedAt)}` : `${formatClock(e.startedAt)} – ${formatClock(end)}`;
  return `${range} · ${formatDuration(end - e.startedAt)}`;
}
