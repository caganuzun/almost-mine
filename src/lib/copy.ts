// Voice: always optimistic, never preachy, honest about the numbers.
// No "late", "wasted" or "over budget" wording anywhere.

/** Bills are not treats, so they don't get the "looked good on you" line. */
const NOT_A_TREAT = /\b(rent|bills?|tax(es)?|loan|insurance|doctor|dentist|medicine|pharmacy|gas|electric(ity)?|water|phone|mortgage|ride|other|that)\b/i;

export function progressLine(pct: number, itemName: string, lastSpendLabel: string | null): string {
  if (lastSpendLabel && NOT_A_TREAT.test(lastSpendLabel)) return `All taken care of. ${itemName} is still ${pct}% yours.`;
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

/** When a planned shift stops by itself. */
export function shiftAutoEndToast(earned: string): string {
  return `Shift done. +${earned} went to your list.`;
}

export function tipsToast(toList: string): string {
  return `Tips saved. ${toList} of them went to your list.`;
}

export function boughtToast(itemName: string, nextName: string | undefined): string {
  return `Enjoy your ${itemName}. Next up: ${nextName ?? 'add something new'}.`;
}

export function skipToast(amount: string, itemName: string | undefined, pct: number | undefined): string {
  if (!itemName || pct === undefined) return `Nice. ${amount} is waiting for your next want.`;
  return `Nice. ${amount} went to ${itemName}. It is ${pct}% yours now.`;
}

export function pastShiftToast(earned: string): string {
  return `Shift added. +${earned} went to your list.`;
}

/** Shown when the timer says the shift ran very long, in case they forgot to stop it. */
export function longShiftNote(minutes: number): string | null {
  return minutes > 14 * 60 ? 'That was a long one. If you forgot to tap Stop, fix the time here.' : null;
}
