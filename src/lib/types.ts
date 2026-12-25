// All money is stored as integer cents to avoid floating point drift.

/** What the thing is. Filled from a product link (or later by AI from a photo); all optional. */
export type ItemDetails = {
  brand?: string;
  /** Type of product, e.g. "Sneakers". */
  kind?: string;
  /** One or two sentences on what it is. */
  about?: string;
  /** Where it is sold, e.g. "nike.com". */
  store?: string;
};

export type Item = {
  id: string;
  name: string;
  priceCents: number;
  imageUri?: string;
  /** Id of a backed-up photo that is not on this device (yet). Unused while `imageUri` is set. */
  cloudPhoto?: string;
  link?: string;
  details?: ItemDetails;
  createdAt: number;
};

export type Settings = {
  hourlyCents: number;
  /** Share of pay that goes to wants, 1..100. */
  sharePct: number;
  /** How long the last planned shift was, to pre-fill the next one. */
  shiftMinutes?: number;
};

export type ActiveShift = {
  startedAt: number;
  hourlyCents: number;
  sharePct: number;
  /** Planned end. The timer stops here on its own, in case the user forgets to end it. */
  endsAt?: number;
};

export type Shift = ActiveShift & {
  endedAt: number;
  /** Everything this shift sent to wants: the pay share plus the tips share. */
  earnedCents: number;
  /** All tips from this shift, before the share. */
  tipsCents?: number;
};

export type Spend = {
  id: string;
  label: string;
  amountCents: number;
  /** What really came off the list (never below zero), so deleting the spend gives back just that. */
  takenCents?: number;
  at: number;
};

/** Something the user chose not to buy. Its price goes to their list. */
export type Skip = {
  id: string;
  label: string;
  amountCents: number;
  at: number;
  /** Money the user already had when they added the thing, not a skipped buy. */
  had?: true;
};

/** Pay days: the first one not handled yet (start of that local day) and how often they come. */
export type Payday = {
  next: number;
  everyDays: 7 | 14;
  /** "Later" was tapped: stay quiet until then. */
  snoozedUntil?: number;
};

export type Purchase = {
  item: Item;
  at: number;
};

export type AppState = {
  version: 1;
  settings: Settings;
  /** Ordered: index 0 is "up next". */
  items: Item[];
  /** Money set aside for wants that is not yet used for a purchase. */
  poolCents: number;
  activeShift: ActiveShift | null;
  shifts: Shift[];
  spends: Spend[];
  /** Things skipped on purpose ("I skipped it"); each one adds to the pool. */
  skips: Skip[];
  purchases: Purchase[];
  /** Label of the last spend, used for the friendly line until the next action. */
  lastSpendLabel: string | null;
  /** False until the welcome flow (pay, share, first item) is done. */
  onboarded: boolean;
  /** How much of the pool the user says is really put aside. Never more than the pool. */
  asideCents?: number;
  /** Missing until asked; null when the user said no. */
  payday?: Payday | null;
};

export type Allocation = Item & {
  gotCents: number;
  /** Whole percent, floored, 0..100. */
  pct: number;
};
