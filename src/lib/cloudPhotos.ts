// Pure helpers for backing up item photos. In the cloud copy of the state a photo is only an id
// (`cloudPhoto`); the picture itself is a private file named after that id. No network calls here.
import { isOwnedPhoto, photoFileName } from './photos';
import type { AppState, Item } from './types';

const ID = /^[a-z0-9_-]{1,80}$/i;
const INLINE = /^data:image\/[a-z0-9.+-]+(?:;name=([a-z0-9_-]{1,80}))?[;,]/i;

/** Ids end up in file paths, so anything odd in a downloaded state is refused. */
export function isPhotoId(id: unknown): id is string {
  return typeof id === 'string' && ID.test(id);
}

export function isInlinePhoto(uri: string | undefined): uri is string {
  return !!uri && uri.startsWith('data:');
}

const hashes = new Map<string, string>();

/** Same picture, same id (cyrb53). Remembered, because it runs on every change. */
function hashId(text: string): string {
  const known = hashes.get(text);
  if (known) return known;
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  const id = `h${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}-${text.length.toString(36)}`;
  if (hashes.size > 200) hashes.clear();
  hashes.set(text, id);
  return id;
}

/** Id of a photo this device holds, or null for web links and anything we can't back up. */
export function photoId(uri: string | undefined): string | null {
  if (!uri) return null;
  if (isOwnedPhoto(uri)) {
    const id = photoFileName(uri)!.replace(/\.[^.]*$/, '');
    return isPhotoId(id) ? id : null;
  }
  const inline = INLINE.exec(uri);
  if (inline) return inline[1] ?? hashId(uri);
  return null;
}

/** Keep the id next to an inline photo, so a downloaded picture is not taken for a new one. */
export function nameInlinePhoto(dataUri: string, id: string): string {
  return dataUri.replace(/^(data:[^;,]+)/, `$1;name=${id}`);
}

function mapItems(state: AppState, fn: (it: Item) => Item): AppState {
  return {
    ...state,
    items: state.items.map(fn),
    purchases: state.purchases.map((p) => ({ ...p, item: fn(p.item) })),
  };
}

function allItems(state: AppState): Item[] {
  return [...state.items, ...state.purchases.map((p) => p.item)];
}

/** The copy that goes to the cloud: ids instead of pictures and paths. Links to web pictures stay. */
export function toCloud(state: AppState): AppState {
  return mapItems(state, ({ imageUri, cloudPhoto, ...rest }) => {
    if (imageUri && /^https?:/i.test(imageUri)) return { ...rest, imageUri };
    const id = photoId(imageUri) ?? (isPhotoId(cloudPhoto) ? cloudPhoto : null);
    return id ? { ...rest, cloudPhoto: id } : rest;
  });
}

/** True when two states differ at most in which photos are already on this device. */
export function sameInCloud(a: AppState, b: AppState): boolean {
  return JSON.stringify(toCloud(a)) === JSON.stringify(toCloud(b));
}

/** Photos this state holds on the device: id to uri. */
export function localPhotos(state: AppState): Map<string, string> {
  const out = new Map<string, string>();
  for (const it of allItems(state)) {
    const id = photoId(it.imageUri);
    if (id) out.set(id, it.imageUri!);
  }
  return out;
}

/** Every photo id the state uses, on this device or not. */
export function usedPhotos(state: AppState): Set<string> {
  return new Set(allItems(toCloud(state)).flatMap((it) => it.cloudPhoto ?? []));
}

/** Photos that still have to be downloaded. */
export function missingPhotos(state: AppState): Set<string> {
  return new Set(allItems(state).flatMap((it) => (!it.imageUri && isPhotoId(it.cloudPhoto) ? it.cloudPhoto : [])));
}

/** Put pictures that are now on this device into the items waiting for them. */
export function fillPhotos(state: AppState, photos: ReadonlyMap<string, string>): AppState {
  if (![...missingPhotos(state)].some((id) => photos.has(id))) return state;
  return mapItems(state, (it) => {
    const uri = !it.imageUri && it.cloudPhoto ? photos.get(it.cloudPhoto) : undefined;
    if (!uri) return it;
    const { cloudPhoto: _, ...rest } = it;
    return { ...rest, imageUri: uri };
  });
}

/** For when browser storage is full: keep the list and history, leave the pictures out. */
export function dropInlinePhotos(state: AppState): AppState {
  return mapItems(state, (it) => {
    if (!isInlinePhoto(it.imageUri)) return it;
    const { imageUri, ...rest } = it;
    return { ...rest, cloudPhoto: photoId(imageUri) ?? undefined };
  });
}

/** Browser "blob:" pictures stop working after a reload; earlier versions saved them. */
export function dropDeadPhotos(state: AppState): AppState {
  return mapItems(state, (it) => {
    if (!it.imageUri?.startsWith('blob:')) return it;
    const { imageUri: _, ...rest } = it;
    return rest;
  });
}
