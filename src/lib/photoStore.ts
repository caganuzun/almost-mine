// Copies picked photos into the app's own folder so they survive the picker's cache being cleared.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { PHOTO_DIR, photoFileName, photoFileNameFor, photosInUse } from './photos';
import type { AppState } from './types';

// expo-file-system has no web support; the web picker already gives a data uri that persists.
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
 * If anything fails, return the original uri so adding the item still works.
 */
export async function savePhoto(sourceUri: string, itemId: string): Promise<string> {
  if (!supported) return sourceUri;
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
