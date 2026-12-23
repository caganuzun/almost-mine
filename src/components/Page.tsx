import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Section } from '../lib/legal';
import type { SymbolName } from '../lib/symbols';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';
import { TAB_BAR_SPACE, TabBar } from './TabBar';
import { Drawing } from './Drawing';
import { Icon } from './ui';

/** A full screen with a back button and a title, for settings and the info pages. */
export function Page({ title, children, tabBar }: { title: string; children: ReactNode; tabBar?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + (tabBar ? TAB_BAR_SPACE : 28) },
        ]}
      >
        {tabBar ? null : (
          <View style={styles.top}>
            <BackButton />
          </View>
        )}
        <Text accessibilityRole="header" style={styles.h1} numberOfLines={2}>
          {title}
        </Text>
        {children}
      </ScrollView>
      {tabBar ? <TabBar /> : null}
    </View>
  );
}

export function BackButton() {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={styles.icon}
    >
      <Icon name="arrow-back" size={24} />
    </Pressable>
  );
}

/** A white group of rows, like the grouped lists in iOS Settings. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={{ gap: 8 }}>
      {title ? (
        <Text accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </Text>
      ) : null}
      <View style={styles.group}>{children}</View>
    </View>
  );
}

type RowProps = {
  symbol?: SymbolName;
  label: string;
  value?: string;
  onPress?: () => void;
  first?: boolean;
  tone?: 'normal' | 'quiet';
  hint?: string;
};

export function Row({ symbol, label, value, onPress, first, tone = 'normal', hint }: RowProps) {
  const colors = useColors();
  const styles = useStyles();
  const content = (
    <>
      {symbol ? <Drawing name={symbol} size={32} /> : null}
      <Text style={[styles.rowLabel, tone === 'quiet' && { color: colors.sub }]}>{label}</Text>
      <View style={styles.rowEnd}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {onPress ? <Icon name="chevron-forward" size={18} color="#8A938C" /> : null}
      </View>
    </>
  );
  const style = [styles.row, !first && styles.rowLine];
  if (!onPress) {
    return (
      <View style={style} accessible accessibilityLabel={value ? `${label}, ${value}` : label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && { backgroundColor: colors.soft }]}
    >
      {content}
    </Pressable>
  );
}

/** Headed paragraphs for the privacy policy, terms and FAQ. */
export function Sections({ sections }: { sections: Section[] }) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      {sections.map((s, i) => (
        <View key={s.title} style={[styles.section, i > 0 && styles.rowLine]}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {s.title}
          </Text>
          <Text style={styles.sectionBody}>{s.body}</Text>
        </View>
      ))}
    </View>
  );
}

export const usePageStyles = themed((colors) => StyleSheet.create({
  note: { fontFamily: fonts.medium, fontSize: 13, color: colors.sub, textAlign: 'center', paddingHorizontal: 8 },
}));

const useStyles = themed((colors) => StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 16, maxWidth: 430, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  h1: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: colors.ink, paddingHorizontal: 4 },
  icon: { width: 52, height: 52, borderRadius: radius.button, backgroundColor: colors.tile, alignItems: 'center', justifyContent: 'center' },
  groupTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub, paddingHorizontal: 6 },
  group: { backgroundColor: colors.tile, borderRadius: radius.tile, overflow: 'hidden' },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  rowLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sub },
  section: { padding: 16, gap: 6 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  sectionBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.sub },
}));
