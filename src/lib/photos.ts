// Pure helpers for item photos kept in the app's own folder. No file system calls here.
import type { AppState } from './types';

/** Folder inside the app's document directory that holds copied item photos. */
export const PHOTO_DIR = 'item-photos';
const MARKER = `/${PHOTO_DIR}/`;

/** True if the uri points into our own photo folder (so we may delete it). */
export function isOwnedPhoto(uri: string | undefined | null): uri is string {
  return !!uri && uri.includes(MARKER) && !!photoFileName(uri);
}

/** File name of an owned photo, e.g. "abc-123.jpg". */
export function photoFileName(uri: string): string | null {
  const i = uri.lastIndexOf(MARKER);
  if (i < 0) return null;
  const name = uri.slice(i + MARKER.length);
  return name && !name.includes('/') ? name : null;
}

/** File name for a new copy: item id + the source extension (jpg if unknown). */
export function photoFileNameFor(id: string, sourceUri: string): string {
  const clean = sourceUri.split(/[?#]/)[0];
  const last = clean.slice(clean.lastIndexOf('/') + 1);
  const m = /\.([a-z0-9]{2,5})$/i.exec(last);
  const ext = m ? m[1].toLowerCase() : 'jpg';
  const safeId = id.replace(/[^a-z0-9_-]/gi, '_');
  return `${safeId}.${ext}`;
}

/**
 * The app's folder path can change between installs/updates on iOS.
 * Point an owned photo at the current folder; leave anything else as is.
 */
export function rebasePhotoUri(uri: string, photoDirUri: string): string {
  if (!isOwnedPhoto(uri)) return uri;
  const base = photoDirUri.endsWith('/') ? photoDirUri : `${photoDirUri}/`;
  return base + photoFileName(uri);
}

/** Every owned photo still in use. Bought items keep their photo. */
export function photosInUse(state: AppState): Set<string> {
  const out = new Set<string>();
  for (const it of state.items) if (isOwnedPhoto(it.imageUri)) out.add(photoFileName(it.imageUri)!);
  for (const p of state.purchases) if (isOwnedPhoto(p.item.imageUri)) out.add(photoFileName(p.item.imageUri)!);
  return out;
}

/** Owned photo names used in `prev` that `next` no longer uses: safe to delete. */
export function droppedPhotos(prev: AppState, next: AppState): string[] {
  const keep = photosInUse(next);
  return [...photosInUse(prev)].filter((n) => !keep.has(n));
}

/** Rewrite every owned photo uri in the state to the current folder. */
export function rebaseState(state: AppState, photoDirUri: string): AppState {
  const fix = <T extends { imageUri?: string }>(it: T): T =>
    it.imageUri && isOwnedPhoto(it.imageUri) ? { ...it, imageUri: rebasePhotoUri(it.imageUri, photoDirUri) } : it;
  return {
    ...state,
    items: state.items.map(fix),
    purchases: state.purchases.map((p) => ({ ...p, item: fix(p.item) })),
  };
}
