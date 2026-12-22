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
  /** Show the "PAID" stamp. */
  visible: boolean;
  /** Changes each time confetti should fire (0 = never fired). */
  burst: number;
  reduceMotion: boolean;
  width: number;
  height: number;
};

/** Confetti over the item photo plus a stamp that comes down when the item is fully paid for. */
export function Celebration({ visible, burst, reduceMotion, width, height }: Props) {
  const pieces = useMemo(() => makeConfetti(36, burst || 7), [burst]);
  const pop = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (!visible) {
      pop.value = 0;
      return;
    }
    if (burst > 0 && !reduceMotion) {
      // Comes down on the photo like a rubber stamp.
      pop.value = 2.4;
      pop.value = withDelay(250, withSpring(1, { damping: 14, stiffness: 220 }));
    } else {
      pop.value = 1;
    }
  }, [visible, burst, reduceMotion, pop]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: pop.value === 0 ? 0 : Math.min(1, 2.6 - pop.value),
    transform: [{ rotate: '-11deg' }, { scale: pop.value }],
  }));

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {burst > 0 && !reduceMotion && width > 0
        ? pieces.map((p, i) => <Piece key={`${burst}-${i}`} piece={p} width={width} height={height} />)
        : null}
      <Animated.View style={[styles.badge, badgeStyle]} accessibilityRole="text" accessibilityLiveRegion="polite">
        <Text style={styles.paid}>PAID</Text>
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
          // Round, like the dots a hole punch leaves behind.
          height: piece.size,
          borderRadius: piece.size,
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
    top: '34%',
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 6,
    borderColor: colors.stamp,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 24,
  },
  paid: { fontFamily: fonts.display, fontSize: 76, lineHeight: 78, letterSpacing: 3, color: colors.stamp },
  badgeText: { fontFamily: fonts.bold, fontSize: 18, color: colors.stamp, marginBottom: 4 },
});
