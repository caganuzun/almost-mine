import { shiftEarnedCents } from './money';
import type { AppState, Item, Settings } from './types';

export const initialState: AppState = {
  version: 1,
  settings: { hourlyCents: 2000, sharePct: 20 },
  items: [],
  poolCents: 0,
  activeShift: null,
  shifts: [],
  spends: [],
  purchases: [],
  lastSpendLabel: null,
  onboarded: false,
};

export type Action =
  | { type: 'startShift'; now: number }
  | { type: 'endShift'; now: number }
  | { type: 'logSpend'; id: string; label: string; amountCents: number; now: number }
  | { type: 'addItem'; item: Item }
  | { type: 'updateItem'; id: string; changes: Partial<Pick<Item, 'name' | 'priceCents' | 'imageUri' | 'link' | 'details'>> }
  | { type: 'removeItem'; id: string }
  | { type: 'moveItem'; id: string; delta: -1 | 1 }
  | { type: 'markBought'; id: string; now: number }
  | { type: 'updateSettings'; settings: Partial<Settings>; now: number }
  | { type: 'completeOnboarding'; settings: Settings; item: Item | null; now: number }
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

function closeShift(state: AppState, now: number): AppState {
  const s = state.activeShift;
  if (!s) return state;
  const earnedCents = shiftEarnedCents(s, now);
  return {
    ...state,
    activeShift: null,
    poolCents: state.poolCents + earnedCents,
    shifts: [...state.shifts, { ...s, endedAt: now, earnedCents }],
  };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;

    case 'startShift':
      if (state.activeShift) return state;
      return {
        ...state,
        lastSpendLabel: null,
        activeShift: {
          startedAt: action.now,
          hourlyCents: state.settings.hourlyCents,
          sharePct: state.settings.sharePct,
        },
      };

    case 'endShift':
      return { ...closeShift(state, action.now), lastSpendLabel: null };

    case 'logSpend': {
      if (!(action.amountCents > 0)) return state;
      const label = action.label.trim() || 'That';
      return {
        ...state,
        // Spending honestly lowers progress, never below zero.
        poolCents: Math.max(0, state.poolCents - action.amountCents),
        spends: [...state.spends, { id: action.id, label, amountCents: action.amountCents, at: action.now }],
        lastSpendLabel: label,
      };
    }

    case 'addItem':
      if (!action.item.name.trim() || !(action.item.priceCents > 0)) return state;
      return { ...state, items: [...state.items, action.item] };

    case 'updateItem': {
      const idx = state.items.findIndex((i) => i.id === action.id);
      if (idx < 0) return state;
      const next = { ...state.items[idx], ...action.changes };
      next.name = next.name.trim();
      if (!next.name || !(next.priceCents > 0)) return state;
      if (!next.link) delete next.link;
      if (!next.imageUri) delete next.imageUri;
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

    case 'markBought': {
      const item = state.items.find((i) => i.id === action.id);
      if (!item) return state;
      return {
        ...state,
        items: state.items.filter((i) => i.id !== action.id),
        poolCents: Math.max(0, state.poolCents - item.priceCents),
        purchases: [...state.purchases, { item, at: action.now }],
        lastSpendLabel: null,
      };
    }

    case 'completeOnboarding': {
      const { hourlyCents, sharePct } = action.settings;
      if (!(hourlyCents > 0) || !(sharePct >= 1 && sharePct <= 100)) return state;
      const item = action.item;
      const validItem = item && item.name.trim() && item.priceCents > 0 ? item : null;
      return {
        ...state,
        settings: { hourlyCents, sharePct },
        items: validItem ? [...state.items, validItem] : state.items,
        onboarded: true,
      };
    }

    case 'updateSettings': {
      const next = { ...state.settings, ...action.settings };
      if (!(next.hourlyCents > 0) || !(next.sharePct >= 1 && next.sharePct <= 100)) return state;
      // If a shift is running, bank what was earned at the old rate and continue at the new one.
      if (state.activeShift) {
        const closed = closeShift(state, action.now);
        return {
          ...closed,
          settings: next,
          activeShift: { startedAt: action.now, hourlyCents: next.hourlyCents, sharePct: next.sharePct },
        };
      }
      return { ...state, settings: next };
    }
  }
}
