// Copies picked photos into the app's own folder so they survive the picker's cache being cleared.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { PHOTO_DIR, photoFileName, photoFileNameFor, photosInUse } from './photos';
import { isPhotoId, nameInlinePhoto } from './cloudPhotos';
import { shrinkPhoto, type SmallPhoto } from './shrinkPhoto';
import type { AppState } from './types';

// expo-file-system has no web support; there a photo lives inside the saved state as a data uri.
const supported = Platform.OS !== 'web';

function photoDir(): Directory {
  return new Directory(Paths.document, PHOTO_DIR);
}

/** Current uri of the photo folder (it can move between installs on iOS). */
export function photoDirUri(): string | null {
  return supported ? photoDir().uri : null;
}

/**
 * Copy a picked photo into the app folder and return the new uri.
 * In the browser: a small data uri, because the picker's "blob:" uri dies on reload.
 * If anything fails, return the original uri so adding the item still works.
 */
export async function savePhoto(sourceUri: string, itemId: string): Promise<string> {
  if (!supported) {
    return shrinkPhoto(sourceUri).then(
      (p) => p.uri,
      () => sourceUri,
    );
  }
  try {
    const dir = photoDir();
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const dest = new File(dir, photoFileNameFor(itemId, sourceUri));
    if (dest.exists) dest.delete();
    await new File(sourceUri).copy(dest);
    return dest.uri;
  } catch {
    return sourceUri;
  }
}

/** Delete owned photos by file name. Missing files are fine. */
export function deletePhotos(names: string[]): void {
  if (!supported || names.length === 0) return;
  const dir = photoDir();
  for (const name of names) {
    try {
      const f = new File(dir, name);
      if (f.exists) f.delete();
    } catch {
      // Best effort: a leftover file is cleaned by the next sweep.
    }
  }
}

/** Delete files in the photo folder that no item or purchase uses (e.g. after a crash). */
export function sweepUnusedPhotos(state: AppState): void {
  if (!supported) return;
  try {
    const dir = photoDir();
    if (!dir.exists) return;
    const keep = photosInUse(state);
    const unused = dir
      .list()
      .filter((e): e is File => e instanceof File)
      .map((f) => photoFileName(f.uri) ?? f.name)
      .filter((n) => !keep.has(n));
    deletePhotos(unused);
  } catch {
    // Ignore: cleanup must never break the app.
  }
}

/** Photos already in the app folder: id to uri. Empty in the browser. */
export function storedPhotos(): Map<string, string> {
  const out = new Map<string, string>();
  if (!supported) return out;
  try {
    const dir = photoDir();
    if (!dir.exists) return out;
    for (const f of dir.list()) {
      const id = f.name.replace(/\.[^.]*$/, '');
      if (f instanceof File && isPhotoId(id)) out.set(id, f.uri);
    }
  } catch {
    // Treated as not stored: the photo is downloaded again.
  }
  return out;
}

/** A small copy of a photo, ready to upload. */
export async function readForUpload(uri: string): Promise<{ body: ArrayBuffer | Blob; type: SmallPhoto['type'] }> {
  const small = await shrinkPhoto(uri);
  if (!supported) return { body: await (await fetch(small.uri)).blob(), type: small.type };
  const temp = new File(small.uri);
  try {
    return { body: await temp.arrayBuffer(), type: small.type };
  } finally {
    if (temp.exists) temp.delete();
  }
}

const EXTENSIONS: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** Download a backed-up photo and return the uri to show it with. */
export async function storeDownloaded(url: string, id: string, type: string): Promise<string> {
  if (!supported) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Photo download failed: ${res.status}`);
    return nameInlinePhoto(await blobToDataUri(await res.blob()), id);
  }
  const dir = photoDir();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const dest = new File(dir, `${id}.${EXTENSIONS[type] ?? 'jpg'}`);
  return (await File.downloadFileAsync(url, dest, { idempotent: true })).uri;
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
