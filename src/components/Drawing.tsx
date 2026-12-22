import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { SymbolName } from '../lib/symbols';
import { colors } from '../theme';
import { Icon } from './ui';

/** The app's own drawings, made by scripts/symbols/make-symbols.js. */
export const SYMBOLS: Record<SymbolName, number> = {
  bell: require('../../assets/symbols/bell.png'),
  clothes: require('../../assets/symbols/clothes.png'),
  coffee: require('../../assets/symbols/coffee.png'),
  coin: require('../../assets/symbols/coin.png'),
  food: require('../../assets/symbols/food.png'),
  fun: require('../../assets/symbols/fun.png'),
  gift: require('../../assets/symbols/gift.png'),
  other: require('../../assets/symbols/other.png'),
  photo: require('../../assets/symbols/photo.png'),
  ride: require('../../assets/symbols/ride.png'),
  save: require('../../assets/symbols/save.png'),
  spend: require('../../assets/symbols/spend.png'),
  store: require('../../assets/symbols/store.png'),
  work: require('../../assets/symbols/work.png'),
};

/** Decorative: the text or label next to it says the same thing to screen readers. */
export function Drawing({ name, size = 48, faded }: { name: SymbolName; size?: number; faded?: boolean }) {
  return (
    <Image source={SYMBOLS[name]} style={{ width: size, height: size, opacity: faded ? 0.22 : 1 }} contentFit="contain" accessible={false} />
  );
}

/** Work, then coins, then the thing you want: the whole app in three pictures. */
export function HowItWorks({ size = 60 }: { size?: number }) {
  return (
    <View style={styles.row} accessible accessibilityLabel="Work, collect money, get the thing you want">
      <Drawing name="work" size={size} />
      <Icon name="arrow-forward" size={22} color={colors.teal} />
      <Drawing name="coin" size={size} />
      <Icon name="arrow-forward" size={22} color={colors.teal} />
      <Drawing name="gift" size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
});
