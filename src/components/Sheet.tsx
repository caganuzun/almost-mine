import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '../theme';
import { Button } from './ui';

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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.h3}>{title}</Text>
        {children}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Button title={submitTitle} onPress={onSubmit} style={{ flex: 2 }} />
          <Button title="Cancel" kind="secondary" onPress={() => router.back()} style={{ flex: 1 }} />
        </View>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center' },
  h3: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.4, color: colors.ink, marginBottom: 4 },
  error: { fontFamily: fonts.semibold, color: colors.sub, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
