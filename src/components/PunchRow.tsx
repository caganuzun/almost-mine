import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

/** Ten slim steps, one per 10%, so progress reads without the number. */
export function PunchRow({ pct }: { pct: number }) {
  return (
    <View style={styles.row} accessible={false}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={styles.step}>
          <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, (pct - i * 10) * 10))}%` }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.fill },
});
