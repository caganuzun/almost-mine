import { StyleSheet, Text } from 'react-native';

import { themed } from '../store/Theme';
import { fonts } from '../theme';

/** The name as the idea: "Almost" is still pale, "Mine" has its full color. */
export function Wordmark() {
  const styles = useStyles();
  return (
    <Text style={styles.name} accessibilityRole="header" accessibilityLabel="Almost Mine">
      <Text style={styles.almost}>{'Almost\n'}</Text>
      Mine
    </Text>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  name: { fontFamily: fonts.display, fontSize: 64, lineHeight: 66, letterSpacing: -2, color: colors.blue },
  almost: { color: colors.pale },
}));
