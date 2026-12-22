// Draws the "half black and white, half color" picture the widget shows.
// Widgets can't blend layers themselves (Android widgets have no filters at all),
// so the app renders the picture with Skia and saves it where the widget can read it.
import { ClipOp, ImageFormat, Skia } from '@shopify/react-native-skia';
import { Directory, File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';

import { fillImageName, grayHeight } from '../lib/widget';

const SIZE = 600;
const EDGE = 4;

// Luminance weights (Rec. 709): turns a color pixel into its gray value.
const GRAY = [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];

export function widgetImageDir(): Directory | null {
  if (!widgetsDirectory) return null;
  const dir = new Directory(widgetsDirectory, 'fill');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Render the fill picture for `pct` into the shared widget folder and return its uri. Null on any failure. */
export async function renderFillImage(photoUri: string, itemId: string, pct: number): Promise<string | null> {
  try {
    const dir = widgetImageDir();
    if (!dir) return null;
    const out = new File(dir, fillImageName(itemId, pct));
    if (out.exists) return out.uri;

    const img = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(photoUri));
    const surface = Skia.Surface.MakeOffscreen(SIZE, SIZE);
    if (!img || !surface) return null;

    // "Cover" crop: take the biggest centered square of the photo.
    const w = img.width();
    const h = img.height();
    const side = Math.min(w, h);
    const src = Skia.XYWHRect((w - side) / 2, (h - side) / 2, side, side);
    const dst = Skia.XYWHRect(0, 0, SIZE, SIZE);
    const canvas = surface.getCanvas();

    canvas.drawImageRect(img, src, dst, Skia.Paint());

    const cut = grayHeight(SIZE, pct);
    if (cut > 0) {
      const gray = Skia.Paint();
      gray.setColorFilter(Skia.ColorFilter.MakeMatrix(GRAY));
      canvas.save();
      canvas.clipRect(Skia.XYWHRect(0, 0, SIZE, cut), ClipOp.Intersect, true);
      canvas.drawImageRect(img, src, dst, gray);
      canvas.restore();
    }
    if (cut > 0 && cut < SIZE) {
      const edge = Skia.Paint();
      edge.setColor(Skia.Color('#003B37'));
      canvas.drawRect(Skia.XYWHRect(0, cut - EDGE / 2, SIZE, EDGE), edge);
    }

    surface.flush();
    const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 85);
    out.write(bytes);
    return out.uri;
  } catch {
    return null;
  }
}

/** Delete fill pictures the widget no longer uses. */
export function cleanFillImages(keep: Set<string>): void {
  try {
    const dir = widgetImageDir();
    if (!dir) return;
    for (const entry of dir.list()) {
      if (entry instanceof File && !keep.has(entry.name)) entry.delete();
    }
  } catch {
    // Best effort; the next update tries again.
  }
}
