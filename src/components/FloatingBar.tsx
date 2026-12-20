import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, lift } from '../theme';
import { Icon, type IconName } from './ui';

const TABS: { path: '/' | '/history' | '/settings'; label: string; icon: IconName; iconOn: IconName }[] = [
  { path: '/', label: 'Home', icon: 'home-outline', iconOn: 'home' },
  { path: '/history', label: 'History', icon: 'time-outline', iconOn: 'time' },
  { path: '/settings', label: 'Settings', icon: 'settings-outline', iconOn: 'settings' },
];

/** Bottom bar that floats over the page, for the three main screens. */
export function FloatingBar() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 4 }]}>
      <View style={styles.bar} accessibilityRole="tablist">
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
              style={[styles.tab, on && styles.tabOn]}
            >
              <Icon name={on ? t.iconOn : t.icon} size={24} color={on ? colors.blue : colors.ink} />
              <Text style={[styles.label, on && { color: colors.blue }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Space to leave under scrolling content so the bar does not cover it. */
export const FLOATING_BAR_SPACE = 104;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    width: '90%',
    maxWidth: 400,
    padding: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(251,249,246,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    ...lift,
    shadowOpacity: 0.14,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 58, borderRadius: 999 },
  tabOn: { backgroundColor: colors.card },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ink },
});
