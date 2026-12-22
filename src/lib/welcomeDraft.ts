import type { ItemDraft } from './item';

/** What someone typed in the welcome flow so far, so closing the app halfway loses nothing. */
export type WelcomeDraft = { step: number; item: ItemDraft; pay: string; sharePct: number; skipped: boolean };

export const WELCOME_DRAFT_KEY = 'almost-mine/welcome-draft/v1';

/**
 * `keepPhoto` is false on phones: a photo no saved item uses is deleted at the next launch,
 * so the draft must not point to it.
 */
export function packWelcomeDraft(d: WelcomeDraft, keepPhoto: boolean): string {
  return JSON.stringify(keepPhoto ? d : { ...d, item: { ...d.item, imageUri: undefined } });
}

/** Read a stored draft. Null for nothing, broken or unexpected content. */
export function readWelcomeDraft(raw: string | null, steps: number): WelcomeDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<WelcomeDraft> | null;
    const it = d?.item;
    if (!d || !it || typeof it.name !== 'string' || typeof it.price !== 'string' || typeof it.link !== 'string') return null;
    if (typeof d.pay !== 'string' || !Number.isInteger(d.step) || d.step! < 0 || d.step! >= steps) return null;
    if (typeof d.sharePct !== 'number' || !(d.sharePct >= 1 && d.sharePct <= 100)) return null;
    return { step: d.step!, item: it, pay: d.pay, sharePct: d.sharePct, skipped: d.skipped === true };
  } catch {
    return null;
  }
}
