import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

/** The name as the idea: the letters are filled up almost to the top. */
export function Wordmark({ size = 112 }: { size?: number }) {
  const line = size * 0.86;
  const type = { fontFamily: fonts.display, fontSize: size, lineHeight: line };
  const height = line * 2;
  return (
    <View style={{ height }} accessible accessibilityRole="header" accessibilityLabel="Almost Mine">
      <Text style={[type, { color: '#fff' }]}>{'Almost\nMine'}</Text>
      <View style={[styles.fill, { height: height * 0.72 }]}>
        <Text style={[type, styles.bottom, { color: colors.blue }]}>{'Almost\nMine'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
