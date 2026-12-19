// Web: the card is not captured (view-shot needs html2canvas there), so sharing is native only.
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export type CardNode = ComponentRef<typeof View>;

export const canShareCard = false;

export async function shareCardImage(_ref: RefObject<CardNode | null>): Promise<void> {
  throw new Error('Sharing the card is not available on web.');
}
