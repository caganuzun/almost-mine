import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '../theme';
import { Icon, type IconName } from './ui';

const TABS: { path: '/' | '/history' | '/settings'; label: string; icon: IconName }[] = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/history', label: 'History', icon: 'time' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
];

/** Bottom bar for the three main screens. Sits on the page like the edge of a counter. */
export function TabBar() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const on = path === t.path;
        return (
          <Pressable
            key={t.path}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}
            onPress={() => {
              if (on) return;
              if (t.path === '/') router.dismissTo('/');
              else router.navigate(t.path);
            }}
            style={styles.tab}
          >
            <View style={[styles.mark, on && { backgroundColor: colors.bg }]} />
            <Icon name={t.icon} size={25} color={on ? '#fff' : colors.blueSub} />
            <Text style={[styles.label, on && { color: '#fff' }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Space to leave under scrolling content so the bar does not cover it. */
export const TAB_BAR_SPACE = 82;

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', backgroundColor: colors.blue },
  tab: { flex: 1, maxWidth: 160, height: 66, alignItems: 'center', justifyContent: 'center', gap: 1 },
  mark: { position: 'absolute', top: 0, width: 44, height: 5 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.blueSub },
});
