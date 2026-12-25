import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { clampPct, fillDurationMs, shouldCelebrate, shownPct } from '../lib/celebrate';
import { themed } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Celebration } from './Celebration';
import { useSymbols } from './Drawing';

type Props = {
  uri?: string;
  /** A picture that ships with the app, instead of uri. */
  source?: number;
  name: string;
  pct: number;
  /** Stable id of the item, so a new item taking the spot does not animate or celebrate. Defaults to name. */
  itemKey?: string;
  /** Photo height; defaults to 300. */
  height?: number;
};

/**
 * The item photo starts black and white and turns to color from the bottom up as it fills.
 * Native: a gray layer with mixBlendMode "saturation" desaturates the unfilled top part.
 * Web: a grayscale copy of the image is clipped over the top part.
 * The unfilled part is also paler, and a label with the percentage rides on the color edge,
 * so the level is clear even on a black and white product. No photo yet: a drawn gift fills up instead.
 * The color edge glides to each new percentage (Reanimated). When the same item reaches 100%,
 * confetti falls and an "It's all yours!" badge pops in.
 * TODO: verify the blend on a real iPhone and Android device.
 */
export function FillPhoto({ uri, source, name, pct, itemKey, height = PHOTO_H }: Props) {
  const styles = useStyles();
  const symbols = useSymbols();
  const p = clampPct(pct);
  const key = itemKey ?? name;
  const photo = uri ? { uri } : source;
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
    <View style={[styles.wrap, { height }]} accessibilityLabel={`${name}, ${shownPct(p)} yours`} onLayout={onLayout}>
      {photo ? (
        <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Image source={symbols.gift} style={styles.gift} contentFit="contain" />
        </View>
      )}

      <Animated.View style={[styles.gray, grayStyle]} pointerEvents="none">
        {Platform.OS !== 'web' ? null : photo ? (
          <Image
            source={photo}
            contentFit="cover"
            // Same height as the photo so it lines up with the color image below.
            style={[styles.webGray, { height }]}
          />
        ) : (
          <View style={[styles.webGray, styles.placeholder, { height }]}>
            <Image source={symbols.gift} style={styles.gift} contentFit="contain" />
          </View>
        )}
      </Animated.View>
      <Animated.View style={[styles.haze, grayStyle]} pointerEvents="none" />
      <Animated.View style={[styles.edge, edgeStyle]} pointerEvents="none" />
      {p < 100 ? (
        <Animated.View style={[styles.bubble, bubbleStyle]} pointerEvents="none">
          <Text style={styles.bubbleText}>{shownPct(p)}</Text>
        </Animated.View>
      ) : null}

      <Celebration visible={p >= 100} burst={burst} reduceMotion={reduceMotion} width={size.width} height={size.height} />

    </View>
  );
}

const PHOTO_H = 300;
const BUBBLE_H = 36;

const useStyles = themed((colors) => StyleSheet.create({
  wrap: { height: PHOTO_H, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: colors.photoBg },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.photoBg },
  gift: { width: '52%', height: '52%' },
  haze: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.haze },
  bubble: {
    position: 'absolute',
    top: 0,
    right: 14,
    height: BUBBLE_H,
    borderRadius: BUBBLE_H / 2,
    paddingHorizontal: 13,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  bubbleText: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: '#14452F', fontVariant: ['tabular-nums'] },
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
    backgroundColor: '#FFFFFF',
  },
}));
