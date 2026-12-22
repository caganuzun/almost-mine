// Copies item photos to the signed-in user's private folder in Supabase Storage and back.
// Rules (only the owner can read, add or remove) are in supabase/migrations.
import { localPhotos, missingPhotos, usedPhotos } from './cloudPhotos';
import { readForUpload, storeDownloaded } from './photoStore';
import { supabase } from './supabase';
import type { AppState } from './types';

const BUCKET = 'item-photos';
const PAGE = 100;
/** Leave fresh files alone: another device may have added them a moment before its list arrives. */
const FRESH_MS = 10 * 60_000;

type Backup = { type: string; createdAt: number };

const bucket = () => supabase.storage.from(BUCKET);

async function listBackup(userId: string): Promise<Map<string, Backup>> {
  const out = new Map<string, Backup>();
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await bucket().list(userId, { limit: PAGE, offset });
    if (error) throw error;
    for (const f of data) {
      out.set(f.name, { type: String(f.metadata?.mimetype ?? ''), createdAt: Date.parse(f.created_at ?? '') || 0 });
    }
    if (data.length < PAGE) return out;
  }
}

async function remove(userId: string, names: string[]) {
  for (let i = 0; i < names.length; i += PAGE) {
    const { error } = await bucket().remove(names.slice(i, i + PAGE).map((n) => `${userId}/${n}`));
    if (error) throw error;
  }
}

/**
 * Make the backup match `state`: fetch photos this device lacks, upload new ones, remove unused ones.
 * Each fetched photo is reported right away. False if something should be tried again later.
 */
export async function syncPhotos(
  userId: string,
  state: AppState,
  onPhoto: (id: string, uri: string) => void,
): Promise<boolean> {
  const backup = await listBackup(userId);
  let ok = true;

  for (const id of missingPhotos(state)) {
    const file = backup.get(id);
    if (!file) continue; // Not uploaded by the other device yet.
    try {
      const { data, error } = await bucket().createSignedUrl(`${userId}/${id}`, 120);
      if (error) throw error;
      onPhoto(id, await storeDownloaded(data.signedUrl, id, file.type));
    } catch {
      ok = false;
    }
  }

  for (const [id, uri] of localPhotos(state)) {
    if (backup.has(id)) continue;
    try {
      const { body, type } = await readForUpload(uri);
      const { error } = await bucket().upload(`${userId}/${id}`, body, { contentType: type });
      if (error) throw error;
    } catch {
      ok = false;
    }
  }

  const used = usedPhotos(state);
  const old = Date.now() - FRESH_MS;
  // An empty list means everything was erased, so nothing may stay behind.
  const unused = [...backup].filter(([id, f]) => !used.has(id) && (used.size === 0 || f.createdAt < old));
  await remove(userId, unused.map(([id]) => id));
  return ok;
}

/** Before the account goes: remove every photo in the user's folder. */
export async function removeAllPhotos(userId: string): Promise<void> {
  await remove(userId, [...(await listBackup(userId)).keys()]);
}
