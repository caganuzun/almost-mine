// Reads a product page's own tags (Open Graph, schema.org JSON-LD) to fill in an item.
// Free and on-device: no AI and no server. Some stores block this; then the user types it in.
import type { ItemDetails } from './types';

export type ProductInfo = {
  name?: string;
  priceCents?: number;
  imageUrl?: string;
} & ItemDetails;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

function decode(s: string): string {
  return s
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(s: string | undefined, max: number): string | undefined {
  if (!s) return undefined;
  const t = decode(s);
  if (!t) return undefined;
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** <meta property|name="key" content="..."> in any attribute order. */
function metaTags(html: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const key = /\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content = /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag);
    const val = content?.[1] ?? content?.[2];
    if (key && val && !out.has(key)) out.set(key, val);
  }
  return out;
}

type Json = unknown;

function asArray(v: Json): Json[] {
  return Array.isArray(v) ? v : v == null ? [] : [v];
}

function isType(node: Json, type: string): node is Record<string, Json> {
  if (!node || typeof node !== 'object') return false;
  const t = (node as Record<string, Json>)['@type'];
  return asArray(t).some((x) => typeof x === 'string' && x.toLowerCase() === type);
}

function findProduct(root: Json, depth = 0): Record<string, Json> | null {
  if (depth > 6 || !root || typeof root !== 'object') return null;
  if (isType(root, 'product')) return root;
  for (const v of Array.isArray(root) ? root : Object.values(root as object)) {
    const hit = findProduct(v, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function text(v: Json): string | undefined {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (v && typeof v === 'object' && !Array.isArray(v)) return text((v as Record<string, Json>).name);
  if (Array.isArray(v)) return text(v[0]);
  return undefined;
}

function imageOf(v: Json): string | undefined {
  const first = asArray(v)[0];
  if (typeof first === 'string') return first;
  if (first && typeof first === 'object') return text((first as Record<string, Json>).url) ?? text((first as Record<string, Json>).contentUrl);
  return undefined;
}

function priceOf(offers: Json): { cents?: number; seller?: string } {
  for (const o of asArray(offers)) {
    if (!o || typeof o !== 'object') continue;
    const r = o as Record<string, Json>;
    const raw = text(r.price) ?? text(r.lowPrice) ?? text((asArray(r.priceSpecification)[0] as Record<string, Json> | undefined)?.price);
    const currency = text(r.priceCurrency);
    if (raw && (!currency || currency.toUpperCase() === 'USD')) {
      const cents = toCents(raw);
      if (cents) return { cents, seller: text(r.seller) };
    }
  }
  return {};
}

/** "$1,299.00" or 129.9 -> cents; undefined if it is not a positive price. */
function toCents(raw: string): number | undefined {
  const n = parseFloat(raw.replace(/,/g, '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
}

function absolute(url: string | undefined, base: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(decode(url), base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Store name from the address, e.g. "https://www.nike.com/t/x" -> "nike.com". */
export function storeFromUrl(url: string): string | undefined {
  const m = /^https?:\/\/([^/?#:]+)/i.exec(url);
  return m ? m[1].toLowerCase().replace(/^(www\d?|m|shop)\./, '') : undefined;
}

/** Pull what we can from a product page's HTML. Pure, so it is easy to test. */
export function parseProductPage(html: string, pageUrl: string): ProductInfo {
  const meta = metaTags(html);
  let product: Record<string, Json> | null = null;
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      product = findProduct(JSON.parse(m[1].trim()));
    } catch {
      product = null;
    }
    if (product) break;
  }

  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  const { cents, seller } = product ? priceOf(product.offers) : {};
  const metaPrice = meta.get('product:price:amount') ?? meta.get('og:price:amount') ?? meta.get('price');
  const metaCurrency = (meta.get('product:price:currency') ?? meta.get('og:price:currency') ?? 'USD').toUpperCase();

  return {
    name: clip(text(product?.name) ?? meta.get('og:title') ?? meta.get('twitter:title') ?? title, 80),
    priceCents: cents ?? (metaPrice && metaCurrency === 'USD' ? toCents(metaPrice) : undefined),
    imageUrl: absolute(imageOf(product?.image) ?? meta.get('og:image') ?? meta.get('twitter:image'), pageUrl),
    brand: clip(text(product?.brand) ?? meta.get('product:brand') ?? meta.get('og:brand'), 40),
    kind: clip(lastCrumb(text(product?.category)), 40),
    about: clip(text(product?.description) ?? meta.get('og:description') ?? meta.get('description'), 220),
    store: clip(seller ?? meta.get('og:site_name') ?? storeFromUrl(pageUrl), 40),
  };
}

/** "Clothing > Shoes > Sneakers" -> "Sneakers". */
function lastCrumb(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const parts = s.split(/\s*[>/|›]\s*/).filter(Boolean);
  return parts[parts.length - 1];
}

/** Store search pages for an item name, so the user can see where it is sold. */
export function shopLinks(name: string): { label: string; url: string }[] {
  const q = encodeURIComponent(name.trim());
  if (!q) return [];
  return [
    { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}` },
    { label: 'Amazon', url: `https://www.amazon.com/s?k=${q}` },
    { label: 'Walmart', url: `https://www.walmart.com/search?q=${q}` },
  ];
}

/** Download a product page and read it. Returns null if the store blocks it or it times out. */
export async function fetchProductInfo(url: string, timeoutMs = 8000): Promise<ProductInfo | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'text/html' } });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 1_500_000);
    const info = parseProductPage(html, res.url || url);
    return info.name || info.priceCents || info.imageUrl ? info : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
