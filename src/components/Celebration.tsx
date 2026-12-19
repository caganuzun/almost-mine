import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CELEBRATE_LINE, ConfettiPiece, makeConfetti } from '../lib/celebrate';
import { colors, fonts } from '../theme';

type Props = {
  /** Show the "It's all yours!" badge. */
  visible: boolean;
  /** Changes each time confetti should fire (0 = never fired). */
  burst: number;
  reduceMotion: boolean;
  width: number;
  height: number;
};

/** Confetti over the item photo plus a badge that pops in when the item is fully paid for. */
export function Celebration({ visible, burst, reduceMotion, width, height }: Props) {
  const pieces = useMemo(() => makeConfetti(36, burst || 7), [burst]);
  const pop = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (!visible) {
      pop.value = 0;
      return;
    }
    if (burst > 0 && !reduceMotion) {
      pop.value = 0.4;
      pop.value = withSpring(1, { damping: 9, stiffness: 160 });
    } else {
      pop.value = 1;
    }
  }, [visible, burst, reduceMotion, pop]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 1.6),
    transform: [{ scale: pop.value }],
  }));

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {burst > 0 && !reduceMotion && width > 0
        ? pieces.map((p, i) => <Piece key={`${burst}-${i}`} piece={p} width={width} height={height} />)
        : null}
      <Animated.View style={[styles.badge, badgeStyle]} accessibilityRole="text" accessibilityLiveRegion="polite">
        <Text style={styles.badgeText}>{CELEBRATE_LINE}</Text>
      </Animated.View>
    </View>
  );
}

function Piece({ piece, width, height }: { piece: ConfettiPiece; width: number; height: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.in(Easing.quad) }));
  }, [piece, t]);

  const style = useAnimatedStyle(() => {
    const y = -20 + t.value * (height + 40);
    const x = piece.x * width + piece.drift * 40 * t.value;
    return {
      opacity: t.value === 0 ? 0 : t.value > 0.85 ? (1 - t.value) / 0.15 : 1,
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${piece.spin * t.value}deg` }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: piece.size,
          height: piece.round ? piece.size : piece.size * 0.45,
          borderRadius: piece.round ? piece.size : 2,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0 },
  badge: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: colors.done,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: colors.navy,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 20, letterSpacing: -0.4, color: colors.ink },
});
