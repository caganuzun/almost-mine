import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, fonts, lift, radius } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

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

/** Full pill button: petrol for the main action, sand for the rest. */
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
      <Text style={[ui.buttonText, primary ? { color: '#fff', fontSize: 17 } : { color: colors.blue, fontSize: 16 }]}>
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [ui.circleWrap, pressed && { opacity: 0.8 }]}
    >
      <View style={[ui.circle, live && { backgroundColor: colors.teal }]}>
        <Icon name={icon} size={24} color="#fff" />
      </View>
      <Text style={ui.circleLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** White floating pill holding one or more icon buttons. */
export function PillBar({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[ui.pillBar, style]}>{children}</View>;
}

/** Teal avatar dot inside a pill, like a profile button. */
export function PillAvatar({ label, onPress, letter }: { label: string; onPress: () => void; letter?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={ui.pillIcon}>
      <View style={ui.avatarDot}>{letter ? <Text style={ui.avatarText}>{letter}</Text> : null}</View>
    </Pressable>
  );
}

export function PillIcon({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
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
  return (
    <View style={ui.plusPill}>
      <Text style={ui.plusText}>{children}</Text>
    </View>
  );
}

/** Sand track with a white thumb on the chosen option. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  format = String,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <View style={ui.segTrack} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={String(o)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o)}
            style={[ui.segItem, on && ui.segOn]}
          >
            <Text style={[ui.segText, on && { color: colors.ink, fontFamily: fonts.bold }]}>{format(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor="#A39C91" style={ui.input} {...props} />
    </View>
  );
}

export const ui = StyleSheet.create({
  tile: { backgroundColor: colors.tile, borderRadius: radius.tile, paddingVertical: 16, paddingHorizontal: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sub },
  num: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.8, color: colors.ink },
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
    borderRadius: 26,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.blue },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tile,
    borderRadius: 999,
    paddingHorizontal: 8,
    height: 50,
    gap: 4,
    ...lift,
  },
  pillIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarDot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: colors.soft,
  },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  plusPill: { backgroundColor: colors.plus, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8 },
  plusText: { fontFamily: fonts.bold, fontSize: 16, color: colors.plusText },
  segTrack: { flexDirection: 'row', backgroundColor: colors.track, borderRadius: 999, padding: 4 },
  segItem: { flex: 1, minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.tile, ...lift, shadowOpacity: 0.06 },
  segText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.sub },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.sub },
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
});
