import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { SymbolName } from '../lib/symbols';
import { useIsDark } from '../store/Theme';

/** The app's own drawings, made by scripts/symbols/make-symbols.js. */
const LIGHT: Record<SymbolName, number> = {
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

const DARK: Record<SymbolName, number> = {
  bell: require('../../assets/symbols/dark/bell.png'),
  clothes: require('../../assets/symbols/dark/clothes.png'),
  coffee: require('../../assets/symbols/dark/coffee.png'),
  coin: require('../../assets/symbols/dark/coin.png'),
  food: require('../../assets/symbols/dark/food.png'),
  fun: require('../../assets/symbols/dark/fun.png'),
  gift: require('../../assets/symbols/dark/gift.png'),
  other: require('../../assets/symbols/dark/other.png'),
  photo: require('../../assets/symbols/dark/photo.png'),
  ride: require('../../assets/symbols/dark/ride.png'),
  save: require('../../assets/symbols/dark/save.png'),
  spend: require('../../assets/symbols/dark/spend.png'),
  store: require('../../assets/symbols/dark/store.png'),
  work: require('../../assets/symbols/dark/work.png'),
};

/** The drawings in the colors of the current theme. */
export function useSymbols() {
  return useIsDark() ? DARK : LIGHT;
}

/** Decorative: the text or label next to it says the same thing to screen readers. */
export function Drawing({ name, size = 48, faded }: { name: SymbolName; size?: number; faded?: boolean }) {
  const symbols = useSymbols();
  return (
    <Image source={symbols[name]} style={{ width: size, height: size, opacity: faded ? 0.22 : 1 }} contentFit="contain" accessible={false} />
  );
}

/** Work, then coins, then the thing you want: the whole app in three pictures. */
export function HowItWorks({ size = 60 }: { size?: number }) {
  return (
    <View style={styles.row} accessible accessibilityLabel="Work, collect money, get the thing you want">
      <Drawing name="work" size={size} />
      <Drawing name="coin" size={size} />
      <Drawing name="gift" size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
});
