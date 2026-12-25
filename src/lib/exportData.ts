import type { AppState, Item } from './types';

export type ExportFile = { name: string; json: string };

const dollars = (cents: number) => Math.round(cents) / 100;

/** Photos are local file paths that mean nothing off this phone, so only "has photo" is kept. */
function plainItem(it: Item) {
  return {
    name: it.name,
    price: dollars(it.priceCents),
    link: it.link ?? null,
    details: it.details ?? null,
    hasPhoto: !!(it.imageUri || it.cloudPhoto),
    added: new Date(it.createdAt).toISOString(),
  };
}

/** A readable copy of everything the app stores, in dollars and ISO dates. */
export function buildExport(state: AppState, now: number): ExportFile {
  const iso = (t: number) => new Date(t).toISOString();
  const data = {
    app: 'Almost Mine',
    exportedAt: iso(now),
    settings: { hourlyPay: dollars(state.settings.hourlyCents), sharePercent: state.settings.sharePct },
    setAsideForWants: dollars(Math.max(0, state.poolCents)),
    reallyPutAside: dollars(state.asideCents ?? 0),
    payday: state.payday ? { next: iso(state.payday.next), everyDays: state.payday.everyDays } : null,
    list: state.items.map(plainItem),
    shiftRunning: state.activeShift ? { startedAt: iso(state.activeShift.startedAt) } : null,
    shifts: state.shifts.map((s) => ({
      startedAt: iso(s.startedAt),
      endedAt: iso(s.endedAt),
      hourlyPay: dollars(s.hourlyCents),
      sharePercent: s.sharePct,
      toWants: dollars(s.earnedCents),
      ...(s.tipsCents ? { tips: dollars(s.tipsCents) } : {}),
    })),
    spends: state.spends.map((s) => ({ label: s.label, amount: dollars(s.amountCents), at: iso(s.at) })),
    skips: state.skips.map((s) => ({ label: s.label, amount: dollars(s.amountCents), at: iso(s.at), ...(s.had ? { alreadyHad: true } : {}) })),
    bought: state.purchases.map((p) => ({ ...plainItem(p.item), boughtAt: iso(p.at) })),
  };
  const day = iso(now).slice(0, 10);
  return { name: `almost-mine-${day}.json`, json: JSON.stringify(data, null, 2) };
}
