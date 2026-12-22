import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { themed } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Shown for a broken link into the app (e.g. an old widget or notification). */
export default function NotFound() {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          This page wandered off.
        </Text>
        <Text style={styles.body}>Your list is safe. Let&apos;s head back.</Text>
        <Link href="/" replace style={styles.link} accessibilityRole="button">
          Go to my list
        </Link>
      </View>
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 16 },
  card: { backgroundColor: colors.tile, borderRadius: radius.photo, padding: 24, gap: 8, alignItems: 'center', maxWidth: 430, width: '100%', alignSelf: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.medium, fontSize: 15, color: colors.sub, textAlign: 'center' },
  link: { marginTop: 8, fontFamily: fonts.bold, fontSize: 16, color: colors.blue, padding: 12 },
}));
