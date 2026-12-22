import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { clampPct, fillDurationMs, shouldCelebrate } from '../lib/celebrate';
import { colors, fonts } from '../theme';
import { Celebration } from './Celebration';
import { SYMBOLS } from './Drawing';

type Props = {
  uri?: string;
  name: string;
  pct: number;
  /** Stable id of the item, so a new item taking the spot does not animate or celebrate. Defaults to name. */
  itemKey?: string;
  /** Color of the page behind it, seen through the cut corners and the hole. Defaults to the page green. */
  page?: string;
  /** Photo height; defaults to 300. */
  height?: number;
};

/**
 * The item photo starts black and white and turns to color from the bottom up as it fills.
 * Native: a gray layer with mixBlendMode "saturation" desaturates the unfilled top part.
 * Web: a grayscale copy of the image is clipped over the top part.
 * The unfilled part is also paler, and a flag with the percentage rides on the color edge,
 * so the level is clear even on a black and white product. No photo yet: a drawn gift fills up instead.
 * The color edge glides to each new percentage (Reanimated). When the same item reaches 100%,
 * confetti falls and an "It's all yours!" badge pops in.
 * TODO: verify the blend on a real iPhone and Android device.
 */
export function FillPhoto({ uri, name, pct, itemKey, height = PHOTO_H, page = colors.bg }: Props) {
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

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(10, Math.min(height - BUBBLE_H - 10, ((100 - shown.value) / 100) * height - BUBBLE_H / 2)) }],
  }));

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
  }

  return (
    <View style={[styles.wrap, { height }]} accessibilityLabel={`${name}, ${p}% yours`} onLayout={onLayout}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Image source={SYMBOLS.gift} style={styles.gift} contentFit="contain" />
        </View>
      )}

      <Animated.View style={[styles.gray, grayStyle]} pointerEvents="none">
        {Platform.OS !== 'web' ? null : uri ? (
          <Image
            source={{ uri }}
            contentFit="cover"
            // Same height as the photo so it lines up with the color image below.
            style={[styles.webGray, { height }]}
          />
        ) : (
          <View style={[styles.webGray, styles.placeholder, { height }]}>
            <Image source={SYMBOLS.gift} style={styles.gift} contentFit="contain" />
          </View>
        )}
      </Animated.View>
      <Animated.View style={[styles.haze, grayStyle]} pointerEvents="none" />
      <Animated.View style={[styles.edge, edgeStyle]} pointerEvents="none" />
      {/* The shape of a price tag: two cut corners and a hole for the string. */}
      <View style={[styles.corner, { left: -CUT, backgroundColor: page }]} pointerEvents="none" />
      <View style={[styles.corner, { right: -CUT, backgroundColor: page }]} pointerEvents="none" />
      <View style={[styles.hole, { backgroundColor: page }]} pointerEvents="none" />
      {p < 100 ? (
        <Animated.View style={[styles.bubble, bubbleStyle]} pointerEvents="none">
          <Text style={styles.bubbleText}>{p}%</Text>
        </Animated.View>
      ) : null}

      <Celebration visible={p >= 100} burst={burst} reduceMotion={reduceMotion} width={size.width} height={size.height} />

    </View>
  );
}

const PHOTO_H = 300;
const BUBBLE_H = 52;
const CUT = 34;

const styles = StyleSheet.create({
  wrap: { height: PHOTO_H, overflow: 'hidden', backgroundColor: colors.photoBg },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  corner: { position: 'absolute', top: -CUT, width: CUT * 2, height: CUT * 2, transform: [{ rotate: '45deg' }] },
  hole: { position: 'absolute', top: 12, alignSelf: 'center', width: 34, height: 34, borderRadius: 17, borderWidth: 6, borderColor: colors.blue },
  gift: { width: '78%', height: '78%' },
  haze: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(255,255,255,0.4)' },
  bubble: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: BUBBLE_H,
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
  bubbleText: { fontFamily: fonts.display, fontSize: 38, lineHeight: 46, color: '#fff' },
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
    height: 4,
    backgroundColor: colors.blue,
  },
});
