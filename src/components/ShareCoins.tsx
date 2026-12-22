import { Pressable, StyleSheet, Text, View } from 'react-native';

import { coinsForShare, shareInCoins } from '../lib/onboarding';
import { themed } from '../store/Theme';
import { fonts } from '../theme';
import { Drawing } from './Drawing';

/** The share for wants as ten coins: tap a coin and everything up to it goes to the list. */
export function ShareCoins({ pct, onChange }: { pct: number; onChange: (pct: number) => void }) {
  const styles = useStyles();
  const lit = coinsForShare(pct);
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.coins}>
        {Array.from({ length: 10 }, (_, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: i + 1 === lit }}
            accessibilityLabel={`$${i + 1} of every $10`}
            onPress={() => onChange((i + 1) * 10)}
            style={({ pressed }) => [styles.coin, pressed && { opacity: 0.7 }]}
          >
            <Drawing name="coin" size={54} faded={i >= lit} />
          </Pressable>
        ))}
      </View>
      <Text style={styles.line}>{shareInCoins(pct)}</Text>
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  coins: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  coin: { width: '20%', alignItems: 'center' },
  line: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, textAlign: 'center' },
}));
