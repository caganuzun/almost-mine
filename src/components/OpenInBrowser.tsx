import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Place } from '../lib/browser';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Button, Icon } from './ui';

/** For people who tapped the link inside TikTok, Instagram and the like: a list made there gets lost. */
export function OpenInBrowser({ phone }: { phone: Place['phone'] }) {
  const colors = useColors();
  const styles = useStyles();
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const browser = phone === 'android' ? 'Chrome' : 'Safari';

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Open this in {browser}
      </Text>
      <View style={styles.row}>
        <Icon name={phone === 'android' ? 'ellipsis-vertical' : 'ellipsis-horizontal'} size={26} color={colors.blue} />
        <Text style={styles.text}>Tap the dots at the top, then Open in browser. In here your list can get lost.</Text>
      </View>
      <Button
        title={copied === 'yes' ? `Copied. Paste it in ${browser}` : copied === 'failed' ? window.location.host : 'Copy the link'}
        kind="secondary"
        onPress={copy}
        style={{ minHeight: 48, backgroundColor: colors.soft }}
      />
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  card: { backgroundColor: colors.tile, borderRadius: radius.tile, padding: 16, gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27, color: colors.blue },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink },
}));
