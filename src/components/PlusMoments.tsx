import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { wholeDollars } from '../lib/money';
import type { SymbolName } from '../lib/symbols';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Drawing, useSymbols } from './Drawing';
import { Icon } from './ui';

/** Small mark on a "+" that belongs to Plus, so nobody is surprised after tapping. */
export function PlusTag() {
  const styles = useStyles();
  return (
    <View style={styles.tag} pointerEvents="none">
      <Text style={styles.tagText}>Plus</Text>
    </View>
  );
}

/** The item is paid for and money keeps coming: show it next to the empty spot it could fill. */
export function SpareMoney({ cents, onPress }: { cents: number; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${wholeDollars(cents)} extra. Pick the next thing`}
      onPress={onPress}
      style={({ pressed }) => [styles.spare, pressed && { opacity: 0.8 }]}
    >
      <Drawing name="coin" size={44} />
      <View style={{ flex: 1 }}>
        <Text style={styles.spareMoney}>{wholeDollars(cents)} extra</Text>
        <Text style={styles.spareText}>What’s next?</Text>
      </View>
      <Icon name="arrow-forward" size={22} color={colors.teal} />
      <View>
        <View style={styles.slot}>
          <Icon name="add" size={28} color={colors.blue} />
        </View>
        <PlusTag />
      </View>
    </Pressable>
  );
}

export type Pic = { key: string; uri?: string; symbol: SymbolName };

/** A row of pictures filling up one after another. With one picture it fills, and then nothing follows. */
export function FillRow({ pics, slots, size }: { pics: Pic[]; slots: number; size: number }) {
  const styles = useStyles();
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) {
      t.value = pics.length > 1 ? 1.5 : 1;
      return;
    }
    // Same clock for every row, so the one-picture row visibly stops while the other keeps going.
    t.value = 0;
    t.value = withDelay(500, withRepeat(withTiming(slots + 1, { duration: (slots + 1) * 1300, easing: Easing.linear }), -1));
  }, [still, slots, pics.length, t]);
  return (
    <View style={styles.row} accessible={false} importantForAccessibility="no-hide-descendants">
      {pics.map((p, i) => (
        <FillTile key={p.key} pic={p} index={i} t={t} size={size} />
      ))}
      {Array.from({ length: slots - pics.length }, (_, i) => (
        <View key={`empty-${i}`} style={[styles.empty, { width: size, height: size, borderRadius: Math.min(radius.tile, size * 0.3) }]} />
      ))}
    </View>
  );
}

function FillTile({ pic, index, t, size }: { pic: Pic; index: number; t: SharedValue<number>; size: number }) {
  const colors = useColors();
  const styles = useStyles();
  const symbols = useSymbols();
  const left = useAnimatedStyle(() => ({ height: (1 - Math.max(0, Math.min(1, t.value - index))) * size }));
  const check = useAnimatedStyle(() => ({ opacity: t.value >= index + 1 ? 1 : 0 }));
  return (
    <View>
      <View style={[styles.tile, { width: size, height: size, borderRadius: Math.min(radius.tile, size * 0.3) }]}>
        {pic.uri ? (
          <Image source={{ uri: pic.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Image source={symbols[pic.symbol]} style={{ width: '74%', height: '74%' }} contentFit="contain" />
        )}
        <Animated.View style={[styles.gray, left]} />
        <Animated.View style={[styles.haze, left]} />
      </View>
      <Animated.View style={[styles.check, check]}>
        <Icon name="checkmark" size={14} color={colors.dark} />
      </Animated.View>
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  tag: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.sheet,
    backgroundColor: colors.blue,
  },
  tagText: { fontFamily: fonts.bold, fontSize: 11, color: colors.onBlue },
  spare: {
    minHeight: 84,
    borderRadius: radius.tile,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spareMoney: { fontFamily: fonts.extrabold, fontSize: 21, letterSpacing: -0.5, color: colors.ink },
  spareText: { fontFamily: fonts.medium, fontSize: 16, color: colors.sub },
  slot: {
    width: 56,
    height: 56,
    borderRadius: Math.min(radius.tile, 18),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sub, opacity: 0.35 },
  row: { flexDirection: 'row', gap: 10 },
  tile: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  // Same trick as FillPhoto: the part that is not paid for yet has no color.
  gray: Platform.select({
    web: { position: 'absolute', top: 0, left: 0, right: 0, backdropFilter: 'grayscale(1)' },
    default: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: '#808080', mixBlendMode: 'saturation' },
  }) as object,
  haze: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(250,248,244,0.6)' },
  check: {
    position: 'absolute',
    right: -5,
    top: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mintStrong,
  },
}));
