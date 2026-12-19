// Turns the on-device photo result into form fields. Pure, so it is easy to test.
import type { ItemDetails } from './types';

export type VisionLabel = { text: string; confidence: number };
export type VisionResult = {
  labels?: VisionLabel[];
  /** Only on iPhones with Apple Intelligence (iOS 27+). */
  guess?: { name?: string; brand?: string; kind?: string; about?: string };
};
export type PhotoGuess = { name?: string } & ItemDetails;

// Labels that describe the scene or material, not the thing someone wants to buy.
const GENERIC = new Set(
  [
    'product', 'object', 'item', 'thing', 'material', 'material property', 'font', 'text', 'rectangle', 'circle',
    'pattern', 'design', 'art', 'room', 'indoor', 'outdoor', 'table', 'floor', 'wall', 'wood', 'hardwood', 'flooring',
    'textile', 'fabric', 'leather', 'plastic', 'metal', 'glass', 'paper', 'cardboard', 'electric blue', 'blue', 'black',
    'white', 'red', 'green', 'grey', 'gray', 'brown', 'pink', 'tints and shades', 'close-up', 'macro photography',
    'still life photography', 'photography', 'selfie', 'person', 'people', 'adult', 'hand', 'finger', 'nail', 'skin',
    'smile', 'sky', 'cloud', 'tree', 'grass', 'plant', 'structure', 'interior design', 'shelf', 'desk', 'counter',
    'monochrome', 'darkness', 'light', 'sunlight', 'shadow', 'triangle', 'square', 'symmetry', 'brand', 'logo',
    'label', 'sign', 'signage', 'conveyance', 'equipment', 'device', 'accessory', 'fashion accessory', 'gadget',
    'clothing', 'apparel', 'footwear', 'consumer electronics', 'personal care', 'household supply', 'kitchen utensil',
  ].map((s) => s.toLowerCase()),
);

/** "running_shoe" -> "Running shoe". */
function tidy(label: string): string {
  const s = label.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function clean(s: string | undefined, max: number): string | undefined {
  const t = s?.replace(/\s+/g, ' ').trim();
  if (!t) return undefined;
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/**
 * Best guess for the form. Prefers Apple's model when it answered; otherwise takes the most
 * confident label that names a thing (not a color, material or scene). Returns {} if unsure.
 */
export function guessFromVision(r: VisionResult | null | undefined): PhotoGuess {
  if (!r) return {};
  const g = r.guess;
  if (g && (g.name?.trim() || g.kind?.trim())) {
    const out: PhotoGuess = {
      name: clean(g.name, 80),
      brand: clean(g.brand, 40),
      kind: clean(g.kind, 40),
      about: clean(g.about, 220),
    };
    for (const k of Object.keys(out) as (keyof PhotoGuess)[]) if (!out[k]) delete out[k];
    return out;
  }
  const best = [...(r.labels ?? [])]
    .filter((l) => l && typeof l.text === 'string' && l.confidence >= 0.3)
    .sort((a, b) => b.confidence - a.confidence)
    .find((l) => !GENERIC.has(tidy(l.text).toLowerCase()));
  if (!best) return {};
  const kind = tidy(best.text);
  return { name: kind, kind };
}
