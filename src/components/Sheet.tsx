import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SymbolName } from '../lib/symbols';
import { themed, useColors } from '../store/Theme';
import { fonts } from '../theme';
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
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.sheet }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <CloseButton />
        <View style={styles.head}>
          <Text accessibilityRole="header" style={styles.h3}>
            {title}
          </Text>
          {symbol ? <Drawing name={symbol} size={76} /> : null}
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

/** Closes a sheet. */
export function CloseButton() {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={6}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]}
    >
      <Icon name="close" size={32} />
    </Pressable>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -10, marginTop: -6 },
  body: { padding: 20, paddingHorizontal: 20, paddingBottom: 28, gap: 16, maxWidth: 430, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 4 },
  h3: { flex: 1, fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.blue },
  error: { fontFamily: fonts.bold, color: colors.error, fontSize: 17 },
  actions: { paddingHorizontal: 20, paddingTop: 12, maxWidth: 470, width: '100%', alignSelf: 'center' },
}));
