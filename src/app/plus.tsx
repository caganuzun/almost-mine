import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePageStyles } from '../components/Page';
import { FillRow, Pic } from '../components/PlusMoments';
import { CloseButton } from '../components/Sheet';
import { Button } from '../components/ui';
import { spareCents, wholeDollars } from '../lib/money';
import { FREE_FEATURES, PLUS_FEATURES, PLUS_ON_SALE, PLUS_PERIOD, PLUS_PRICE } from '../lib/plus';
import { useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Stand-ins for the things people have not added yet. */
const EXAMPLES: Pic[] = [
  { key: 'ex-clothes', symbol: 'clothes' },
  { key: 'ex-fun', symbol: 'fun' },
  { key: 'ex-gift', symbol: 'gift' },
  { key: 'ex-ride', symbol: 'ride' },
];
const SLOTS = 4;

/**
 * What Plus is, in one picture: free fills one thing and stops, Plus goes on to the next.
 * The first picture is the person's own. Price is shown up front; buying is switched off until store purchases are set up.
 */
export default function Plus() {
  const colors = useColors();
  const styles = useStyles();
  const pageStyles = usePageStyles();
  const insets = useSafeAreaInsets();
  const { state } = useAppStore();
  const win = useWindowDimensions();
  // Opened from "+" with a full free list: while Plus is not on sale, let them add anyway.
  const fromAdd = useLocalSearchParams<{ from?: string }>().from === 'add';

  const own: Pic[] = state.items.map((it) => ({ key: it.id, uri: it.imageUri, symbol: 'gift' }));
  const pics = [...own, ...EXAMPLES].slice(0, SLOTS);
  const spare = spareCents(state.poolCents, state.items);
  const size = Math.min(76, Math.floor((Math.min(win.width, 430) - 32 - 40 - 10 * (SLOTS - 1)) / SLOTS));

  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]}>
        <CloseButton />
        <Text accessibilityRole="header" style={styles.h1}>
          {own.length > 0 && spare >= 100 ? `${wholeDollars(spare)} is ready for your next thing` : 'Want more than one?'}
        </Text>

        <View style={[styles.card, styles.free]}>
          <View style={styles.head}>
            <Text style={styles.plan}>Free</Text>
            <Text style={styles.text}>{FREE_FEATURES.join(', ')}</Text>
          </View>
          <FillRow pics={pics.slice(0, 1)} slots={SLOTS} size={size} />
        </View>

        <View style={[styles.card, styles.plus]}>
          <View style={styles.head}>
            <Text style={[styles.plan, styles.onPlus]}>Plus</Text>
            <Text style={styles.price}>
              {PLUS_PRICE}
              <Text style={styles.per}> / {PLUS_PERIOD}</Text>
            </Text>
          </View>
          <FillRow pics={pics} slots={SLOTS} size={size} />
          <View style={{ gap: 2 }}>
            {PLUS_FEATURES.map((f) => (
              <Text key={f} style={[styles.text, styles.onPlus]}>
                {f}
              </Text>
            ))}
          </View>
        </View>

        {PLUS_ON_SALE ? (
          <Button title={`Get Plus for ${PLUS_PRICE}/${PLUS_PERIOD}`} onPress={() => {}} style={styles.main} />
        ) : fromAdd ? (
          <Button title="Free for now. Add it" onPress={() => router.replace('/add-item')} style={styles.main} />
        ) : (
          <Text style={styles.now}>Plus is free for now.</Text>
        )}
        <Button title="Not now" kind="secondary" onPress={() => router.back()} />
        <Text style={[pageStyles.note, { textAlign: 'center' }]}>
          {PLUS_ON_SALE
            ? 'Cancel any time. Payment goes through the App Store or Google Play and renews monthly until you cancel at least 24 hours before the end of the period.'
            : 'We will ask before you ever pay. Cancel any time.'}
        </Text>
      </ScrollView>
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  body: { padding: 16, paddingTop: 20, gap: 14, maxWidth: 430, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: colors.ink, paddingHorizontal: 4 },
  card: { borderRadius: radius.photo, padding: 20, gap: 14 },
  free: { backgroundColor: colors.card },
  plus: { backgroundColor: colors.navy },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap' },
  plan: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: -0.6, color: colors.ink },
  onPlus: { color: '#fff' },
  price: { fontFamily: fonts.extrabold, fontSize: 28, letterSpacing: -0.8, color: '#fff' },
  per: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0, color: colors.blueSub },
  text: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, color: colors.ink },
  main: { minHeight: 66 },
  now: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'center', paddingVertical: 6 },
}));
