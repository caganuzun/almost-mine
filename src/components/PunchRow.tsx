import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

/** Ten holes, one per 10%, punched out like a card. `page` is the color seen through a hole. */
export function PunchRow({ pct, page = colors.bg }: { pct: number; page?: string }) {
  return (
    <View style={styles.row} accessible={false}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={[styles.hole, pct >= (i + 1) * 10 && { backgroundColor: page, borderColor: colors.blue }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  hole: { width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: colors.line },
});
