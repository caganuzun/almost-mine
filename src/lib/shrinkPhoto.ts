import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

/** Wide enough for the full-width share card. */
const MAX_SIDE = 1080;

export type SmallPhoto = { uri: string; type: 'image/webp' | 'image/jpeg' };

async function encode(uri: string, format: SaveFormat.WEBP | SaveFormat.JPEG): Promise<SmallPhoto> {
  const web = Platform.OS === 'web';
  const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
  const image = await context.renderAsync();
  try {
    const out = await image.saveAsync({ format, compress: 0.75, base64: web });
    const type = format === SaveFormat.WEBP ? 'image/webp' : 'image/jpeg';
    if (!web) return { uri: out.uri, type };
    URL.revokeObjectURL(out.uri);
    return { uri: `data:${type};base64,${out.base64}`, type };
  } finally {
    image.release();
    context.release();
  }
}

/**
 * A smaller copy of a photo: a temporary file on phones, a data uri in the browser.
 * WebP keeps see-through backgrounds; Safari can't write it, so it gets a JPEG.
 */
export async function shrinkPhoto(uri: string): Promise<SmallPhoto> {
  try {
    return await encode(uri, SaveFormat.WEBP);
  } catch {
    return encode(uri, SaveFormat.JPEG);
  }
}
