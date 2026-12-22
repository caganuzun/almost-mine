import type { ErrorBoundaryProps } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { themed, useColors } from '../store/Theme';
import { radius } from '../theme';
import { Button } from './ui';

/**
 * Shown instead of a white screen when a screen crashes. Plain system font on purpose:
 * it may show before the app fonts load.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <ScrollView contentContainerStyle={styles.wrap} style={{ backgroundColor: colors.bg }}>
      <View style={styles.card} accessibilityLiveRegion="assertive">
        <Text accessibilityRole="header" style={styles.title}>
          Oops, that didn&apos;t load.
        </Text>
        <Text style={styles.body}>Your list and shifts are saved. Try again and it usually sorts itself out.</Text>
        <Button title="Try again" onPress={() => retry()} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        {__DEV__ ? <Text style={styles.dev}>{error.message}</Text> : null}
      </View>
    </ScrollView>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  card: { backgroundColor: colors.tile, borderRadius: radius.photo, padding: 24, gap: 8, alignItems: 'center', maxWidth: 430, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  body: { fontSize: 15, color: colors.sub, textAlign: 'center', lineHeight: 21 },
  dev: { marginTop: 12, fontSize: 12, color: colors.sub },
}));
