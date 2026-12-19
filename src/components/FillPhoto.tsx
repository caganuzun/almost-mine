import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Props = { uri?: string; name: string; price: string; pct: number };

/**
 * The item photo starts black and white and turns to color from the bottom up as it fills.
 * Native: a gray layer with mixBlendMode "saturation" desaturates the unfilled top part.
 * Web: a grayscale copy of the image is clipped over the top part.
 * TODO: verify the blend on a real iPhone and Android device.
 */
export function FillPhoto({ uri, name, price, pct }: Props) {
  const p = Math.max(0, Math.min(100, pct));
  const unfilled = `${100 - p}%` as const;

  return (
    <View style={styles.wrap} accessibilityLabel={`${name}, ${p}% yours`}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Text style={styles.placeholderText}>{name.slice(0, 1).toUpperCase()}</Text>
        </View>
      )}

      {p < 100 && (
        <View style={[styles.gray, { height: unfilled }]} pointerEvents="none">
          {Platform.OS === 'web' && uri ? (
            <Image
              source={{ uri }}
              contentFit="cover"
              // Same height as the photo so it lines up with the color image below.
              style={styles.webGray}
            />
          ) : null}
        </View>
      )}
      {p > 0 && p < 100 && <View style={[styles.edge, { top: unfilled }]} />}

      <View style={styles.tag}>
        <Text style={styles.tagSmall}>Up next</Text>
        <Text style={styles.tagName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      <View style={styles.price}>
        <Text style={styles.priceText}>{price}</Text>
      </View>
    </View>
  );
}

const PHOTO_H = 300;

const styles = StyleSheet.create({
  wrap: { height: PHOTO_H, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: colors.photoBg },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  placeholderText: { fontFamily: fonts.extrabold, fontSize: 96, color: colors.blue },
  gray: Platform.select({
    web: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
    default: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: '#808080',
      mixBlendMode: 'saturation',
    },
  }) as object,
  webGray: { position: 'absolute', top: 0, left: 0, right: 0, height: PHOTO_H, filter: 'grayscale(1)' } as object,
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#fff',
    shadowColor: colors.blue,
    shadowOpacity: 0.5,
    shadowRadius: 1,
  },
  tag: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    maxWidth: '65%',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  tagSmall: { fontFamily: fonts.semibold, fontSize: 12, color: colors.sub },
  tagName: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  price: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    backgroundColor: colors.navy,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  priceText: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
});
