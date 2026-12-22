export type SymbolName =
  | 'bell'
  | 'clothes'
  | 'coffee'
  | 'coin'
  | 'food'
  | 'fun'
  | 'gift'
  | 'other'
  | 'photo'
  | 'ride'
  | 'save'
  | 'spend'
  | 'store'
  | 'work';

/** Picture choices for "what was it?", so nobody has to type. "Other" opens a text field. */
export const MONEY_KINDS: readonly { label: string; symbol: SymbolName }[] = [
  { label: 'Food', symbol: 'food' },
  { label: 'Coffee', symbol: 'coffee' },
  { label: 'Clothes', symbol: 'clothes' },
  { label: 'Fun', symbol: 'fun' },
  { label: 'Ride', symbol: 'ride' },
  { label: 'Other', symbol: 'other' },
];

/** The picture for a saved spend or skip; `fallback` for labels people typed themselves. */
export function symbolForLabel(label: string, fallback: SymbolName): SymbolName {
  const l = label.trim().toLowerCase();
  return MONEY_KINDS.find((k) => k.label.toLowerCase() === l)?.symbol ?? fallback;
}
