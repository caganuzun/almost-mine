// Voice: always optimistic, never preachy, honest about the numbers.
// No "late", "wasted" or "over budget" wording anywhere.

export function progressLine(pct: number, itemName: string, lastSpendLabel: string | null): string {
  if (lastSpendLabel) return `${lastSpendLabel} looked good on you. ${itemName} is still ${pct}% yours.`;
  if (pct >= 100) return 'Paid for. It is yours!';
  if (pct >= 85) return 'Almost yours. Like, really almost.';
  if (pct >= 50) return 'So close. Start clearing a spot.';
  if (pct >= 20) return 'It is starting to look like yours.';
  return 'Every shift brings it closer.';
}

export function shiftEndToast(earned: string): string {
  return `Nice shift. +${earned} went to your list.`;
}

export function boughtToast(itemName: string, nextName: string | undefined): string {
  return `Enjoy your ${itemName}. Next up: ${nextName ?? 'add something new'}.`;
}
