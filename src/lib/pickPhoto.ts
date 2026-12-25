import * as ImagePicker from 'expo-image-picker';

import { savePhoto } from './photoStore';

/** Let the user pick a picture and keep our own copy under `id`. Null if they changed their mind. */
export async function pickPhoto(id: string, onSaving: (busy: boolean) => void): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (res.canceled || !res.assets[0]) return null;
  // Our own copy (new name each time) survives the picker's cache being cleared.
  // Replaced or removed photos are deleted by the store; unsaved picks are swept on next launch.
  onSaving(true);
  try {
    return await savePhoto(res.assets[0].uri, id);
  } finally {
    onSaving(false);
  }
}
