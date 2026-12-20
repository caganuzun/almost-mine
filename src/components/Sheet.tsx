import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, lift } from '../theme';
import { Button, Icon } from './ui';

type Props = {
  title: string;
  children: ReactNode;
  submitTitle: string;
  onSubmit: () => void;
  error?: string | null;
  /** Extra content under the main buttons, e.g. a remove action. */
  footer?: ReactNode;
};

/** Shared layout for the modal forms (add item, log spend, settings). */
export function Sheet({ title, children, submitTitle, onSubmit, error, footer }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.sheet }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]} keyboardShouldPersistTaps="handled">
        <CloseButton />
        <Text accessibilityRole="header" style={styles.h3}>
          {title}
        </Text>
        {children}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Button title={submitTitle} onPress={onSubmit} />
        </View>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Round floating button that closes a sheet (chevron down). */
export function CloseButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={6}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]}
    >
      <Icon name="chevron-down" size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  close: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...lift,
  },
  body: { padding: 20, paddingHorizontal: 18, gap: 14, maxWidth: 430, width: '100%', alignSelf: 'center' },
  h3: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: colors.ink, marginBottom: 6 },
  error: { fontFamily: fonts.semibold, color: colors.sub, fontSize: 14 },
  actions: { marginTop: 10 },
});
