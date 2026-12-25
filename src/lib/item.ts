import { parseDollars } from './money';
import type { Item, ItemDetails } from './types';

export type ItemDraft = { name: string; price: string; link: string; imageUri?: string; details?: ItemDetails; /** Money they already have for it. */ have?: string };
export type ItemFields = Pick<Item, 'name' | 'priceCents' | 'imageUri' | 'link' | 'details'>;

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
export function validateItemDraft(d: ItemDraft): { ok: true; fields: ItemFields; haveCents: number } | { ok: false; error: string } {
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
  const haveCents = d.have?.trim() ? parseDollars(d.have) : 0;
  if (haveCents === null) return { ok: false, error: 'Type it like 20, or leave it empty.' };
  return { ok: true, haveCents, fields: { name, priceCents, imageUri: d.imageUri, link, details: cleanDetails(d.details) } };
}

/** Prefill the form from a saved item. */
export function draftFromItem(it: Item): ItemDraft {
  const dollars = it.priceCents / 100;
  const price = it.priceCents % 100 === 0 ? String(dollars) : dollars.toFixed(2);
  return { name: it.name, price, link: it.link ?? '', imageUri: it.imageUri, details: it.details };
}

/** Trim the detail fields and drop empty ones; undefined when nothing is left. */
export function cleanDetails(d: ItemDetails | undefined): ItemDetails | undefined {
  if (!d) return undefined;
  const out: ItemDetails = {};
  for (const k of ['brand', 'kind', 'about', 'store'] as const) {
    const v = d[k]?.trim();
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Fill the form from what a product page told us. Only empty fields are filled,
 * so nothing the user already typed is overwritten.
 */
export function mergeProductInfo(
  d: ItemDraft,
  info: { name?: string; priceCents?: number; imageUrl?: string } & ItemDetails,
): ItemDraft {
  const det: ItemDetails = { ...d.details };
  for (const k of ['brand', 'kind', 'about', 'store'] as const) if (!det[k]?.trim() && info[k]) det[k] = info[k];
  return {
    ...d,
    name: d.name.trim() ? d.name : (info.name ?? d.name),
    price: d.price.trim() || !info.priceCents ? d.price : draftPrice(info.priceCents),
    imageUri: d.imageUri ?? info.imageUrl,
    details: cleanDetails(det),
  };
}

function draftPrice(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
