import { fillPhotos } from './cloudPhotos';
import { shiftEarnedCents, startOfDay, tipsToWants } from './money';
import { addDays, nextPayday, paydayDue } from './payday';
import type { AppState, Item, Payday, Settings } from './types';

export const initialState: AppState = {
  version: 1,
  settings: { hourlyCents: 2000, sharePct: 20 },
  items: [],
  poolCents: 0,
  activeShift: null,
  shifts: [],
  spends: [],
  skips: [],
  purchases: [],
  lastSpendLabel: null,
  onboarded: false,
};

export type Action =
  /** `hourlyCents` updates the saved pay if it changed; `minutes` is the planned length. */
  | { type: 'startShift'; now: number; hourlyCents?: number; minutes?: number }
  /** `minutes` lets the user fix the length before saving (forgot to clock out). */
  | { type: 'endShift'; now: number; minutes?: number; tipsCents?: number }
  /** Drop a shift that was started by mistake. Nothing is earned. */
  | { type: 'discardShift' }
  /** Add a shift that already happened, ending now. Uses the current pay and share. */
  | { type: 'logPastShift'; minutes: number; now: number; tipsCents?: number }
  /** Add or correct the tips of a saved shift. */
  | { type: 'setTips'; index: number; startedAt: number; tipsCents: number; now: number }
  | { type: 'logSkip'; id: string; label: string; amountCents: number; now: number }
  | { type: 'moveItemToTop'; id: string }
  /** Erase everything and start the welcome flow again. */
  | { type: 'reset' }
  | { type: 'logSpend'; id: string; label: string; amountCents: number; now: number }
  /** Delete a wrong entry from the history and put the money back to where it was. */
  | { type: 'removeSpend'; id: string }
  | { type: 'removeSkip'; id: string; now: number }
  | { type: 'removeShift'; index: number; startedAt: number; now: number }
  /** `haveCents` is money the user already has for it. */
  | { type: 'addItem'; item: Item; haveCents?: number }
  | { type: 'updateItem'; id: string; changes: Partial<Pick<Item, 'name' | 'priceCents' | 'imageUri' | 'link' | 'details'>> }
  | { type: 'removeItem'; id: string }
  | { type: 'moveItem'; id: string; delta: -1 | 1 }
  | { type: 'markBought'; id: string; now: number }
  | { type: 'updateSettings'; settings: Partial<Settings>; now: number }
  | { type: 'completeOnboarding'; settings: Settings; item: Item | null; haveCents?: number; now: number }
  /** Null means "don't ask me again". */
  | { type: 'setPayday'; payday: Payday | null }
  /** The user really put the money for this pay day aside. */
  | { type: 'paydayDone'; now: number }
  | { type: 'paydayLater'; now: number }
  /** Backed-up photos that just arrived on this device: id to uri. */
  | { type: 'photosReady'; photos: ReadonlyMap<string, string> }
  | { type: 'hydrate'; state: AppState };

/**
 * Fill in fields that older saved states may not have.
 * Someone who already has items or shifts has clearly used the app, so they skip the welcome flow.
 */
export function migrate(saved: Partial<AppState>): AppState {
  const state = { ...initialState, ...saved };
  if (typeof saved.onboarded !== 'boolean') {
    state.onboarded = (saved.items?.length ?? 0) > 0 || (saved.shifts?.length ?? 0) > 0;
  }
  return state;
}

/** Longest shift we accept, typed or timed. */
export const MAX_SHIFT_MINUTES = 24 * 60;

/**
 * Take money off the list. During a shift the live earnings count too, so the pool may go below zero
 * by up to what this shift has earned so far; ending the shift evens it out.
 */
function takeFromPool(state: AppState, cents: number, now: number): number {
  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  return Math.max(Math.min(state.poolCents, 0 - live), state.poolCents - cents);
}

/**
 * A shift that ended up shorter (or was dropped) can leave the pool below zero after a mid-shift spend.
 * The list stops at zero, so those spends took that much less, and deleting one must not give it back.
 */
function settle(state: AppState): AppState {
  let missing = -state.poolCents;
  if (missing <= 0) return state;
  const spends = [...state.spends];
  for (let i = spends.length - 1; i >= 0 && missing > 0; i--) {
    const cut = Math.min(spends[i].takenCents ?? 0, missing);
    if (cut > 0) spends[i] = { ...spends[i], takenCents: spends[i].takenCents! - cut };
    missing -= cut;
  }
  return { ...state, poolCents: 0, spends };
}

/** The most the list can hold: everything earned and saved, minus what was bought. */
function mostPossible(state: AppState): number {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return sum(state.shifts.map((s) => s.earnedCents)) + sum(state.skips.map((s) => s.amountCents)) - sum(state.purchases.map((p) => p.item.priceCents));
}

/** Money the user already had. It is in their hands, so it counts as put aside right away. */
function addHad(state: AppState, cents: number | undefined, itemId: string, now: number): AppState {
  if (!cents || !(cents > 0)) return state;
  return {
    ...state,
    poolCents: state.poolCents + cents,
    asideCents: (state.asideCents ?? 0) + cents,
    skips: [...state.skips, { id: `had-${itemId}`, label: 'Money you had', amountCents: cents, at: now, had: true }],
  };
}

/** Tips as stored on a shift: left out when there are none. */
function tipsField(tipsCents: number | undefined): { tipsCents?: number } {
  const tips = Math.round(tipsCents ?? 0);
  return tips > 0 ? { tipsCents: tips } : {};
}

function closeShift(state: AppState, now: number, minutes?: number, tipsCents?: number): AppState {
  const s = state.activeShift;
  if (!s) return state;
  // A corrected length moves the start, the end stays "now".
  const fixed = minutes !== undefined && minutes > 0 && minutes <= MAX_SHIFT_MINUTES;
  // A planned shift that ran past its end time stops at that time.
  const endedAt = !fixed && s.endsAt && s.endsAt < now ? s.endsAt : now;
  const startedAt = fixed ? now - Math.round(minutes) * 60_000 : s.startedAt;
  const rest = { ...s };
  delete rest.endsAt;
  const tips = tipsField(tipsCents);
  const earnedCents = shiftEarnedCents({ ...rest, startedAt }, endedAt) + tipsToWants(tips.tipsCents ?? 0, s.sharePct);
  return settle({
    ...state,
    activeShift: null,
    poolCents: state.poolCents + earnedCents,
    shifts: [...state.shifts, { ...rest, startedAt, endedAt, earnedCents, ...tips }],
  });
}

export function reducer(state: AppState, action: Action): AppState {
  const next = step(state, action);
  // Spending, deleting or buying can shrink the pool; what is put aside can't be more than that.
  const most = Math.max(0, next.poolCents);
  return (next.asideCents ?? 0) > most ? { ...next, asideCents: most } : next;
}

function step(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;

    case 'photosReady':
      return fillPhotos(state, action.photos);

    case 'startShift': {
      if (state.activeShift) return state;
      const settings = { ...state.settings };
      if (action.hourlyCents !== undefined && action.hourlyCents > 0) settings.hourlyCents = Math.round(action.hourlyCents);
      const mins = action.minutes !== undefined ? Math.round(action.minutes) : 0;
      const planned = mins > 0 && mins <= MAX_SHIFT_MINUTES;
      if (planned) settings.shiftMinutes = mins;
      return {
        ...state,
        settings,
        lastSpendLabel: null,
        activeShift: {
          startedAt: action.now,
          hourlyCents: settings.hourlyCents,
          sharePct: settings.sharePct,
          ...(planned ? { endsAt: action.now + mins * 60_000 } : {}),
        },
      };
    }

    case 'endShift':
      return { ...closeShift(state, action.now, action.minutes, action.tipsCents), lastSpendLabel: null };

    case 'discardShift':
      return settle({ ...state, activeShift: null });

    case 'logPastShift': {
      const mins = Math.round(action.minutes);
      if (!(mins > 0 && mins <= MAX_SHIFT_MINUTES)) return state;
      const shift = {
        startedAt: action.now - mins * 60_000,
        hourlyCents: state.settings.hourlyCents,
        sharePct: state.settings.sharePct,
      };
      const tips = tipsField(action.tipsCents);
      const earnedCents = shiftEarnedCents(shift, action.now) + tipsToWants(tips.tipsCents ?? 0, shift.sharePct);
      return {
        ...state,
        poolCents: state.poolCents + earnedCents,
        shifts: [...state.shifts, { ...shift, endedAt: action.now, earnedCents, ...tips }],
        lastSpendLabel: null,
      };
    }

    case 'setTips': {
      const old = state.shifts[action.index];
      if (!old || old.startedAt !== action.startedAt) return state;
      const tips = tipsField(action.tipsCents);
      const more = tipsToWants(tips.tipsCents ?? 0, old.sharePct) - tipsToWants(old.tipsCents ?? 0, old.sharePct);
      const shift = { ...old, earnedCents: old.earnedCents + more, ...tips };
      if (!tips.tipsCents) delete shift.tipsCents;
      return {
        ...state,
        poolCents: more >= 0 ? state.poolCents + more : takeFromPool(state, -more, action.now),
        shifts: state.shifts.map((s) => (s === old ? shift : s)),
        lastSpendLabel: null,
      };
    }

    case 'logSkip': {
      if (!(action.amountCents > 0)) return state;
      const label = action.label.trim() || 'A treat';
      return {
        ...state,
        poolCents: state.poolCents + action.amountCents,
        skips: [...state.skips, { id: action.id, label, amountCents: action.amountCents, at: action.now }],
        lastSpendLabel: null,
      };
    }

    case 'reset':
      return { ...initialState };

    case 'logSpend': {
      if (!(action.amountCents > 0)) return state;
      const label = action.label.trim() || 'That';
      const poolCents = takeFromPool(state, action.amountCents, action.now);
      return {
        ...state,
        // Spending honestly lowers progress, never below zero.
        poolCents,
        spends: [
          ...state.spends,
          { id: action.id, label, amountCents: action.amountCents, takenCents: state.poolCents - poolCents, at: action.now },
        ],
        lastSpendLabel: label,
      };
    }

    case 'removeSpend': {
      const spend = state.spends.find((s) => s.id === action.id);
      if (!spend) return state;
      // Spends saved before `takenCents` existed don't say what they took, so never go past what is possible.
      const poolCents =
        spend.takenCents !== undefined
          ? state.poolCents + spend.takenCents
          : Math.max(state.poolCents, Math.min(state.poolCents + spend.amountCents, mostPossible(state)));
      return {
        ...state,
        poolCents,
        spends: state.spends.filter((s) => s !== spend),
        lastSpendLabel: null,
      };
    }

    case 'removeSkip': {
      const skip = state.skips.find((s) => s.id === action.id);
      if (!skip) return state;
      return {
        ...state,
        poolCents: takeFromPool(state, skip.amountCents, action.now),
        ...(skip.had ? { asideCents: Math.max(0, (state.asideCents ?? 0) - skip.amountCents) } : {}),
        skips: state.skips.filter((s) => s !== skip),
        lastSpendLabel: null,
      };
    }

    case 'removeShift': {
      const shift = state.shifts[action.index];
      if (!shift || shift.startedAt !== action.startedAt) return state;
      return {
        ...state,
        poolCents: takeFromPool(state, shift.earnedCents, action.now),
        shifts: state.shifts.filter((s) => s !== shift),
        lastSpendLabel: null,
      };
    }

    case 'addItem':
      if (!action.item.name.trim() || !(action.item.priceCents > 0)) return state;
      return addHad({ ...state, items: [...state.items, action.item] }, action.haveCents, action.item.id, action.item.createdAt);

    case 'updateItem': {
      const idx = state.items.findIndex((i) => i.id === action.id);
      if (idx < 0) return state;
      const next = { ...state.items[idx], ...action.changes };
      next.name = next.name.trim();
      if (!next.name || !(next.priceCents > 0)) return state;
      if (!next.link) delete next.link;
      if (!next.imageUri) delete next.imageUri;
      else delete next.cloudPhoto;
      if (!next.details) delete next.details;
      const items = [...state.items];
      items[idx] = next;
      return { ...state, items };
    }

    // Money already earned stays in the pool and flows to the next item.
    case 'removeItem':
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };

    case 'moveItem': {
      const from = state.items.findIndex((i) => i.id === action.id);
      const to = from + action.delta;
      if (from < 0 || to < 0 || to >= state.items.length) return state;
      const items = [...state.items];
      [items[from], items[to]] = [items[to], items[from]];
      return { ...state, items, lastSpendLabel: null };
    }

    case 'moveItemToTop': {
      const from = state.items.findIndex((i) => i.id === action.id);
      if (from <= 0) return state;
      const items = [...state.items];
      const [it] = items.splice(from, 1);
      return { ...state, items: [it, ...items], lastSpendLabel: null };
    }

    case 'markBought': {
      const item = state.items.find((i) => i.id === action.id);
      if (!item) return state;
      return {
        ...state,
        items: state.items.filter((i) => i.id !== action.id),
        poolCents: takeFromPool(state, item.priceCents, action.now),
        ...(state.asideCents ? { asideCents: Math.max(0, state.asideCents - item.priceCents) } : {}),
        purchases: [...state.purchases, { item, at: action.now }],
        lastSpendLabel: null,
      };
    }

    case 'completeOnboarding': {
      const { hourlyCents, sharePct } = action.settings;
      if (!(hourlyCents > 0) || !(sharePct >= 1 && sharePct <= 100)) return state;
      const item = action.item;
      const validItem = item && item.name.trim() && item.priceCents > 0 ? item : null;
      const ready = {
        ...state,
        settings: { hourlyCents, sharePct },
        items: validItem ? [...state.items, validItem] : state.items,
        onboarded: true,
      };
      return validItem ? addHad(ready, action.haveCents, validItem.id, action.now) : ready;
    }

    case 'setPayday':
      return { ...state, payday: action.payday };

    case 'paydayDone': {
      const due = paydayDue(state, action.now);
      if (!due || !state.payday) return state;
      return {
        ...state,
        asideCents: (state.asideCents ?? 0) + due.cents,
        payday: { next: nextPayday(state.payday, action.now), everyDays: state.payday.everyDays },
      };
    }

    case 'paydayLater':
      if (!state.payday) return state;
      return { ...state, payday: { ...state.payday, snoozedUntil: addDays(startOfDay(action.now), 1) } };

    case 'updateSettings': {
      const next = { ...state.settings, ...action.settings };
      if (!(next.hourlyCents > 0) || !(next.sharePct >= 1 && next.sharePct <= 100)) return state;
      // If a shift is running, bank what was earned at the old rate and continue at the new one.
      if (state.activeShift) {
        const endsAt = state.activeShift.endsAt;
        // Past the planned end there is nothing left to continue.
        if (endsAt && endsAt <= action.now) return { ...closeShift(state, action.now), settings: next };
        const closed = closeShift(state, action.now);
        return {
          ...closed,
          settings: next,
          activeShift: { startedAt: action.now, hourlyCents: next.hourlyCents, sharePct: next.sharePct, ...(endsAt ? { endsAt } : {}) },
        };
      }
      return { ...state, settings: next };
    }
  }
}
