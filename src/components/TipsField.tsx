import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { parseDollars } from '../lib/money';
import { themed } from '../store/Theme';
import { fonts } from '../theme';
import { Field } from './ui';

/** Typed tips in cents. Empty means none; null means it is not an amount. */
export function readTips(text: string): number | null {
  return text.trim() === '' ? 0 : parseDollars(text);
}

/** One quiet line for people without tips; one amount box for people with them. */
export function TipsField({ value, onChange, startOpen = false }: { value: string; onChange: (v: string) => void; startOpen?: boolean }) {
  const styles = useStyles();
  const [open, setOpen] = useState(startOpen);
  if (!open) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.link}>
        <Text style={styles.linkText}>+ Add tips</Text>
      </Pressable>
    );
  }
  return (
    <Field label="Tips ($)" accessibilityLabel="Tips in dollars" placeholder="40" keyboardType="decimal-pad" value={value} onChangeText={onChange} autoFocus={!startOpen} selectTextOnFocus />
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 17, color: colors.blue },
}));
