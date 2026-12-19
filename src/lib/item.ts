import { parseDollars } from './money';
import type { Item } from './types';

export type ItemDraft = { name: string; price: string; link: string; imageUri?: string };
export type ItemFields = Pick<Item, 'name' | 'priceCents' | 'imageUri' | 'link'>;

/**
 * Turn what the user typed into a safe http(s) URL, or null if it is not a web link.
 * "nike.com/shoe" becomes "https://nike.com/shoe". Other schemes (javascript:, file:, tel:) are refused.
 */
export function normalizeLink(input: string): string | null {
  const raw = input.trim();
  if (!raw || /\s/.test(raw)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const withScheme = hasScheme ? raw : `https://${raw.replace(/^\/+/, '')}`;
  const m = /^(https?):\/\/([^/?#]+)(.*)$/i.exec(withScheme);
  if (!m) return null;
  const host = m[2].replace(/^[^@]*@/, '');
  // Needs a dot (example.com) or localhost-like host with a port; keeps typos like "shoes" out.
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/i.test(host)) return null;
  return `${m[1].toLowerCase()}://${m[2]}${m[3]}`;
}

/** Check the add/edit form. Returns the clean fields, or a friendly error line. */
export function validateItemDraft(d: ItemDraft): { ok: true; fields: ItemFields } | { ok: false; error: string } {
  const name = d.name.trim();
  if (!name) return { ok: false, error: 'Give it a name.' };
  const priceCents = parseDollars(d.price);
  if (!priceCents) return { ok: false, error: 'Add a price, like 80.' };
  let link: string | undefined;
  if (d.link.trim()) {
    const n = normalizeLink(d.link);
    if (!n) return { ok: false, error: "That link doesn't look right. Try something like nike.com/shoe." };
    link = n;
  }
  return { ok: true, fields: { name, priceCents, imageUri: d.imageUri, link } };
}

/** Prefill the form from a saved item. */
export function draftFromItem(it: Item): ItemDraft {
  const dollars = it.priceCents / 100;
  const price = it.priceCents % 100 === 0 ? String(dollars) : dollars.toFixed(2);
  return { name: it.name, price, link: it.link ?? '', imageUri: it.imageUri };
}
