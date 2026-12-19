// Calls the on-device ItemVision module (modules/item-vision). It exists only in a development
// or store build; in Expo Go and on the web it is missing and this quietly returns {}.
import { requireOptionalNativeModule } from 'expo';

import { guessFromVision, type PhotoGuess, type VisionResult } from './vision';

type ItemVisionModule = { identify(uri: string): Promise<VisionResult> };

const native = requireOptionalNativeModule<ItemVisionModule>('ItemVision');

/** True when this build can guess items from photos. */
export const canIdentifyPhotos = !!native;

/** Guess what is in the photo. Never throws; gives up after `timeoutMs`. */
export async function identifyPhoto(uri: string, timeoutMs = 12000): Promise<PhotoGuess> {
  if (!native) return {};
  try {
    const result = await Promise.race([
      native.identify(uri),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    return guessFromVision(result);
  } catch {
    return {};
  }
}
