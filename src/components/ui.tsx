import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '../theme';

export function Tile({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[ui.tile, style]}>{children}</View>;
}

export function Label({ children, color }: { children: ReactNode; color?: string }) {
  return <Text style={[ui.label, color ? { color } : null]}>{children}</Text>;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function Button({ title, onPress, kind = 'primary', style, disabled, accessibilityLabel }: ButtonProps) {
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        primary ? ui.primary : ui.secondary,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Text style={[ui.buttonText, primary ? { color: '#fff', fontSize: 17 } : { color: colors.ink, fontSize: 15 }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor="#9AA3B5" style={ui.input} {...props} />
    </View>
  );
}

export const ui = StyleSheet.create({
  tile: { backgroundColor: colors.tile, borderRadius: radius.tile, paddingVertical: 14, paddingHorizontal: 16 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sub },
  num: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: -0.6, color: colors.ink },
  button: {
    minHeight: 60,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primary: { backgroundColor: colors.navy },
  secondary: { backgroundColor: colors.tile },
  buttonText: { fontFamily: fonts.extrabold },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sub },
  input: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.tile,
    minHeight: 48,
  },
});
