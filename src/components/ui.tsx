import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const colors = useColors();
  return <Ionicons name={name} size={size} color={color ?? colors.ink} />;
}

export function Tile({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const ui = useUi();
  return <View style={[ui.tile, style]}>{children}</View>;
}

export function Label({ children, color }: { children: ReactNode; color?: string }) {
  const ui = useUi();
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

/** Button: deep green for the main action, quiet for the rest. */
export function Button({ title, onPress, kind = 'primary', style, disabled, accessibilityLabel }: ButtonProps) {
  const colors = useColors();
  const ui = useUi();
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
      <Text
        style={[ui.buttonText, primary ? { color: colors.onBlue, fontFamily: fonts.display, fontSize: 19 } : { color: colors.blue, fontSize: 16 }]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/** Round petrol action with its label underneath (Start shift, Spend...). */
export function CircleAction({
  icon,
  label,
  onPress,
  live,
  accessibilityLabel,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  live?: boolean;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  const ui = useUi();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [ui.circleWrap, pressed && { opacity: 0.8 }]}
    >
      <View style={[ui.circle, live && { backgroundColor: colors.fill }]}>
        <Icon name={icon} size={24} color={colors.onBlue} />
      </View>
      <Text style={ui.circleLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** White floating pill holding one or more icon buttons. */
export function PillBar({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const ui = useUi();
  return <View style={[ui.pillBar, style]}>{children}</View>;
}

export function PillIcon({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const ui = useUi();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [ui.pillIcon, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={23} />
    </Pressable>
  );
}

/** Small sand pill link, like "See all". */
export function Chip({ title, onPress, icon }: { title: string; onPress: () => void; icon?: IconName }) {
  const colors = useColors();
  const ui = useUi();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [ui.chip, pressed && { opacity: 0.7 }]}
    >
      {icon ? <Icon name={icon} size={18} color={colors.blue} /> : null}
      <Text style={ui.chipText}>{title}</Text>
    </Pressable>
  );
}

/** Positive money in a green pill. */
export function PlusPill({ children }: { children: ReactNode }) {
  const ui = useUi();
  return (
    <View style={ui.plusPill}>
      <Text style={ui.plusText}>{children}</Text>
    </View>
  );
}

export function Field({ label, error, style, ...props }: { label: string; error?: string | null } & TextInputProps) {
  const ui = useUi();
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor="#8A938C" style={[ui.input, style, !!error && ui.inputError]} {...props} />
      {error ? (
        <Text style={ui.fieldError} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Browsers draw a box around a focused input; the big bare amount fields look better without it. */
export const noOutline = Platform.select({ web: { outlineStyle: 'none' }, default: {} }) as object;

/** Width of a big amount field, so the dollar sign and the number stay centered together. */
export function bigInputWidth(text: string, digit: number): number {
  return Math.min(260, Math.max(2, text.length + 1) * digit);
}

export const useUi = themed((colors) => StyleSheet.create({
  tile: { backgroundColor: colors.tile, borderRadius: radius.tile, paddingVertical: 16, paddingHorizontal: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sub },
  num: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
  button: {
    minHeight: 54,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: colors.card },
  buttonText: { fontFamily: fonts.bold },
  circleWrap: { alignItems: 'center', gap: 10, minWidth: 72, flex: 1 },
  circle: {
    width: 52,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.blue },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tile,
    borderRadius: radius.button,
    paddingHorizontal: 8,
    height: 50,
    gap: 4,
  },
  pillIcon: { width: 44, height: 44, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.button,
    backgroundColor: colors.soft,
  },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  plusPill: { backgroundColor: colors.plus, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8 },
  plusText: { fontFamily: fonts.bold, fontSize: 16, color: colors.plusText },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sub },
  inputError: { borderColor: colors.error, borderWidth: 2 },
  fieldError: { fontFamily: fonts.bold, fontSize: 16, color: colors.error },
  input: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.tile,
    minHeight: 52,
  },
}));
