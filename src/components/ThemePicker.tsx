import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeChoice } from '../lib/themeChoice';
import { themed, useColors, useTheme } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Icon, type IconName } from './ui';

const OPTIONS: { choice: ThemeChoice; label: string; icon: IconName }[] = [
  { choice: 'light', label: 'Light', icon: 'sunny' },
  { choice: 'dark', label: 'Dark', icon: 'moon' },
  { choice: 'auto', label: 'Like phone', icon: 'phone-portrait' },
];

/** Sun, moon or the phone's own setting. */
export function ThemePicker() {
  const styles = useStyles();
  const colors = useColors();
  const { choice, choose } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={styles.title}>
        Colors
      </Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {OPTIONS.map((o) => {
          const on = o.choice === choice;
          return (
            <Pressable
              key={o.choice}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.label}
              onPress={() => choose(o.choice)}
              style={({ pressed }) => [styles.option, on && styles.on, pressed && { opacity: 0.8 }]}
            >
              <Icon name={o.icon} size={24} color={on ? colors.blue : colors.sub} />
              <Text style={styles.label}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    title: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub, paddingHorizontal: 6 },
    row: { flexDirection: 'row', gap: 10 },
    option: {
      flex: 1,
      minHeight: 78,
      borderRadius: radius.button,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.tile,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    on: { borderColor: colors.blue, backgroundColor: colors.mint },
    label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  }),
);
