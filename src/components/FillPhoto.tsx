import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { clampPct, fillDurationMs, shouldCelebrate } from '../lib/celebrate';
import { colors, fonts, radius } from '../theme';
import { Celebration } from './Celebration';

type Props = {
  uri?: string;
  name: string;
  price: string;
  pct: number;
  /** Stable id of the item, so a new item taking the spot does not animate or celebrate. Defaults to name. */
  itemKey?: string;
  /** Photo height; defaults to 300. */
  height?: number;
  /** Hide the name and price tags (when the card around it shows them). */
  bare?: boolean;
  /** Corner radius; defaults to the photo radius. */
  rounded?: number;
};

/**
 * The item photo starts black and white and turns to color from the bottom up as it fills.
 * Native: a gray layer with mixBlendMode "saturation" desaturates the unfilled top part.
 * Web: a grayscale copy of the image is clipped over the top part.
 * The color edge glides to each new percentage (Reanimated). When the same item reaches 100%,
 * confetti falls and an "It's all yours!" badge pops in.
 * TODO: verify the blend on a real iPhone and Android device.
 */
export function FillPhoto({ uri, name, price, pct, itemKey, height = PHOTO_H, bare, rounded }: Props) {
  const p = clampPct(pct);
  const key = itemKey ?? name;
  const reduceMotion = useReducedMotion();

  const shown = useSharedValue(p);
  const prev = useRef<{ key: string; pct: number } | null>(null);
  const [burst, setBurst] = useState(0);
  const [size, setSize] = useState({ width: 0, height });

  useEffect(() => {
    const before = prev.current;
    if (shouldCelebrate(before, key, p)) setBurst((b) => b + 1);
    if (before && before.key !== key) setBurst(0);

    if (!before || before.key !== key || reduceMotion) {
      shown.value = p;
    } else {
      shown.value = withTiming(p, { duration: fillDurationMs(before.pct, p), easing: Easing.out(Easing.cubic) });
    }
    prev.current = { key, pct: p };
  }, [key, p, reduceMotion, shown]);

  const grayStyle = useAnimatedStyle(() => ({ height: `${100 - shown.value}%` }));
  const edgeStyle = useAnimatedStyle(() => ({
    top: `${100 - shown.value}%`,
    opacity: shown.value > 0.5 && shown.value < 99.5 ? 1 : 0,
  }));

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
  }

  return (
    <View style={[styles.wrap, { height }, rounded !== undefined && { borderRadius: rounded }]} accessibilityLabel={`${name}, ${p}% yours`} onLayout={onLayout}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Text style={styles.placeholderText}>{name.slice(0, 1).toUpperCase()}</Text>
        </View>
      )}

      <Animated.View style={[styles.gray, grayStyle]} pointerEvents="none">
          {Platform.OS === 'web' && uri ? (
            <Image
              source={{ uri }}
              contentFit="cover"
              // Same height as the photo so it lines up with the color image below.
              style={[styles.webGray, { height }]}
            />
          ) : null}
      </Animated.View>
      <Animated.View style={[styles.edge, edgeStyle]} pointerEvents="none" />

      <Celebration visible={p >= 100} burst={burst} reduceMotion={reduceMotion} width={size.width} height={size.height} />

      {bare ? null : (
        <>
          <View style={styles.tag}>
            <Text style={styles.tagSmall}>Up next</Text>
            <Text style={styles.tagName} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <View style={styles.price}>
            <Text style={styles.priceText}>{price}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const PHOTO_H = 300;

const styles = StyleSheet.create({
  wrap: { height: PHOTO_H, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: colors.photoBg },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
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
    shadowColor: colors.teal,
    shadowOpacity: 0.6,
    shadowRadius: 1,
  },
  tag: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    maxWidth: '65%',
    backgroundColor: colors.tile,
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  tagSmall: { fontFamily: fonts.semibold, fontSize: 12, color: colors.sub },
  tagName: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  price: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    backgroundColor: colors.blue,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  priceText: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
});
