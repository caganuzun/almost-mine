import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { pageStyles } from '../components/Page';
import { CloseButton } from '../components/Sheet';
import { Button } from '../components/ui';
import { FREE_FEATURES, PLUS_FEATURES, PLUS_ON_SALE, PLUS_PERIOD, PLUS_PRICE } from '../lib/plus';
import { colors, fonts, radius } from '../theme';

/** The paywall. Price is shown up front; buying is switched off until store purchases are set up. */
export default function Plus() {
  const insets = useSafeAreaInsets();
  // Opened from "+" with a full free list: while Plus is not on sale, let them add anyway.
  const fromAdd = useLocalSearchParams<{ from?: string }>().from === 'add';
  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}>
        <CloseButton />
        <View style={styles.hero}>
          <Text style={styles.kicker}>Almost Mine Plus</Text>
          <Text accessibilityRole="header" style={styles.h1}>
            Want more than one?
          </Text>
          <Text style={styles.price}>
            {PLUS_PRICE}
            <Text style={styles.per}> / {PLUS_PERIOD}</Text>
          </Text>
          <Text style={styles.small}>Cancel any time.</Text>
        </View>

        {/* First thing under the price, so nobody has to scroll to get on with it. */}
        {fromAdd && !PLUS_ON_SALE ? (
          <Button title="Free for now. Add it" onPress={() => router.replace('/add-item')} style={{ minHeight: 66 }} />
        ) : null}

        <List title="With Plus" items={PLUS_FEATURES} mark="✓" />
        {fromAdd ? null : <List title="Free forever" items={FREE_FEATURES} mark="·" quiet />}

        {PLUS_ON_SALE || fromAdd ? null : <Text style={[pageStyles.note, { fontSize: 15 }]}>Everything is free for now.</Text>}
        {fromAdd && !PLUS_ON_SALE ? null : (
          <Button
            title={PLUS_ON_SALE ? `Get Plus for ${PLUS_PRICE}/${PLUS_PERIOD}` : 'Coming soon'}
            disabled={!PLUS_ON_SALE}
            onPress={() => {}}
          />
        )}
        <Button title="Not now" kind="secondary" onPress={() => router.back()} />
        {/* Needed by the stores once Plus can be bought. */}
        {PLUS_ON_SALE ? (
          <Text style={pageStyles.note}>
            Payment goes through the App Store or Google Play. It renews monthly until you cancel at least 24 hours before the end of the
            period.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function List({ title, items, mark, quiet }: { title: string; items: string[]; mark: string; quiet?: boolean }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>
        {title}
      </Text>
      {items.map((it) => (
        <View key={it} style={styles.line}>
          <Text style={[styles.mark, quiet && { color: colors.sub }]} importantForAccessibility="no">
            {mark}
          </Text>
          <Text style={[styles.lineText, quiet && { color: colors.sub }]}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingTop: 20, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center' },
  hero: { backgroundColor: colors.blue, borderRadius: radius.photo, padding: 20, gap: 8 },
  kicker: { fontFamily: fonts.semibold, fontSize: 13, color: colors.blueSub, textTransform: 'uppercase', letterSpacing: 0.4 },
  h1: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.6, lineHeight: 31, color: '#fff' },
  price: { fontFamily: fonts.extrabold, fontSize: 34, letterSpacing: -1, color: '#fff', marginTop: 6 },
  per: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0, color: colors.blueSub },
  small: { fontFamily: fonts.medium, fontSize: 14, color: colors.blueSub },
  card: { backgroundColor: colors.card, borderRadius: radius.tile, padding: 16, gap: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, marginBottom: 2 },
  line: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  mark: { width: 16, fontFamily: fonts.extrabold, fontSize: 16, color: colors.blue },
  lineText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
});
