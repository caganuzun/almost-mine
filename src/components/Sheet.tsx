import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SymbolName } from '../lib/symbols';
import { colors, fonts, lift } from '../theme';
import { Drawing } from './Drawing';
import { Button, Icon } from './ui';

type Props = {
  title: string;
  /** Drawing above the title, so the sheet makes sense without reading. */
  symbol?: SymbolName;
  children: ReactNode;
  submitTitle: string;
  onSubmit: () => void;
  error?: string | null;
  /** Extra content under the main buttons, e.g. a remove action. */
  footer?: ReactNode;
};

/** Shared layout for the modal forms (add item, log spend, settings). */
export function Sheet({ title, symbol, children, submitTitle, onSubmit, error, footer }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.sheet }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <CloseButton />
        <View style={styles.head}>
          {symbol ? <Drawing name={symbol} size={84} /> : null}
          <Text accessibilityRole="header" style={styles.h3}>
            {title}
          </Text>
        </View>
        {children}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {footer}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + 18 }]}>
        <Button title={submitTitle} onPress={onSubmit} style={{ minHeight: 66 }} />
      </View>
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
  body: { padding: 20, paddingHorizontal: 20, paddingBottom: 28, gap: 16, maxWidth: 430, width: '100%', alignSelf: 'center' },
  // Pulled up beside the close button, so the sheet fits without scrolling.
  head: { alignItems: 'center', gap: 10, marginTop: -52, marginBottom: 6, marginHorizontal: 56 },
  h3: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: colors.ink, textAlign: 'center' },
  error: { fontFamily: fonts.bold, color: colors.error, fontSize: 16, textAlign: 'center' },
  actions: { paddingHorizontal: 20, paddingTop: 12, maxWidth: 470, width: '100%', alignSelf: 'center' },
});
