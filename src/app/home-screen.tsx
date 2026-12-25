import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Sheet } from '../components/Sheet';
import { Icon, type IconName } from '../components/ui';
import { currentPlace } from '../lib/browser';
import { useAccount } from '../store/Account';
import { useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

type Step = { icon: IconName; text: string };

const IPHONE: Step[] = [
  { icon: 'share-outline', text: 'Tap Share. If you don’t see it, tap the dots first.' },
  { icon: 'add-circle-outline', text: 'Tap Add to Home Screen.' },
];
const ANDROID: Step[] = [
  { icon: 'ellipsis-vertical', text: 'Tap the dots at the top.' },
  { icon: 'add-circle-outline', text: 'Tap Add to Home screen.' },
];

/** How to put the website on the phone's Home Screen. Browsers don't let us do it for them. */
export default function HomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { session } = useAccount();
  const { state } = useAppStore();
  const [place] = useState(currentPlace);
  const android = place.phone === 'android';
  const last = session && !android ? 'Open it there and sign in once. Your list comes along.' : 'Open Almost Mine from there.';
  const steps = [...(android ? ANDROID : IPHONE), { icon: 'phone-portrait-outline' as const, text: last }];
  // On an iPhone the Home Screen copy starts empty, so a list without an account would stay behind.
  const left = !android && !session && state.onboarded;

  return (
    <Sheet
      title="Put it on your Home Screen"
      submitTitle={left ? 'Keep my list safe first' : 'OK'}
      onSubmit={() => (left ? router.replace('/sign-in') : router.back())}
    >
      {left ? <Text style={styles.note}>It starts empty there. Sign in first, so your list comes along.</Text> : null}
      {steps.map((s, i) => (
        <View key={s.icon} style={styles.step} accessible accessibilityLabel={`${i + 1}. ${s.text}`}>
          <View style={styles.icon}>
            <Icon name={s.icon} size={34} color={colors.blue} />
          </View>
          <Text style={styles.text}>{s.text}</Text>
        </View>
      ))}
    </Sheet>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.card, borderRadius: radius.tile, padding: 14 },
  icon: { width: 56, height: 56, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  text: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.ink },
  note: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.ink },
}));
