import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CARD_EXPORT } from './shareCard';

export type CardNode = ComponentRef<typeof View>;

export const canShareCard = true;

/** Saves the card view as a 1080x1920 PNG and opens the system share sheet. */
export async function shareCardImage(ref: RefObject<CardNode | null>): Promise<void> {
  if (!ref.current) throw new Error('Card is not on screen yet.');
  const uri = await captureRef(ref, { format: 'png', result: 'tmpfile', ...CARD_EXPORT });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your win' });
}
