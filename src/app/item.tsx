import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FillPhoto } from '../components/FillPhoto';
import { ShareCardButton } from '../components/ShareCard';
import { BackButton } from '../components/Page';
import { Button, Chip, Label, PillBar, PillIcon, PlusPill, Tile } from '../components/ui';
import { allocate, formatMoney, hoursLeft, shiftEarnedCents } from '../lib/money';
import { shopLinks } from '../lib/productPage';
import { useAppStore, useTicker } from '../store/AppStore';
import { colors, fonts } from '../theme';

/** One wish in full: the photo filling up, what it is, and where to get it. */
export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);
  const [showHours, setShowHours] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const alloc = useMemo(() => allocate(state.poolCents + live, state.items), [state.poolCents, live, state.items]);
  const idx = alloc.findIndex((i) => i.id === id);
  const it = alloc[idx];

  if (!it) {
    return (
      <View style={styles.gone}>
        <Text style={styles.goneText}>This item isn&apos;t on your list anymore.</Text>
        <Button title="Back to list" onPress={() => router.back()} />
      </View>
    );
  }

  const d = it.details ?? {};
  const facts = [d.brand && { k: 'Brand', v: d.brand }, d.kind && { k: 'Type', v: d.kind }, d.store && { k: 'Sold at', v: d.store }].filter(
    (x): x is { k: string; v: string } => !!x,
  );

  function open(url: string) {
    Linking.openURL(url).catch(() => setNote("Couldn't open that link."));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.top}>
          <BackButton />
          <Label>{idx === 0 ? 'Up next' : `#${idx + 1} on your list`}</Label>
          <PillBar style={{ height: 52 }}>
            <PillIcon
              icon="create-outline"
              label={`Edit ${it.name}`}
              onPress={() => router.push({ pathname: '/edit-item', params: { id: it.id } })}
            />
          </PillBar>
        </View>

        <FillPhoto itemKey={it.id} uri={it.imageUri} name={it.name} price={formatMoney(it.priceCents, { whole: true })} pct={it.pct} />

        <View style={styles.balance}>
          <Text style={styles.balanceName}>Already yours</Text>
          <Text style={styles.big} accessibilityLabel={`${it.pct} percent`}>
            {it.pct}%
          </Text>
          <Text style={styles.amount}>
            {formatMoney(it.gotCents)} of {formatMoney(it.priceCents, { whole: true })}
          </Text>
          {it.pct >= 100 ? (
            <PlusPill>All yours</PlusPill>
          ) : (
            <Chip
              icon={showHours ? 'eye-off-outline' : 'eye-outline'}
              title={showHours ? `${hoursLeft(it.priceCents - it.gotCents, state.settings) ?? '?'} hrs of work to go` : 'Hours still to go'}
              onPress={() => setShowHours((v) => !v)}
            />
          )}
        </View>

        {it.pct >= 100 ? <ShareCardButton item={it} settings={state.settings} /> : null}

        {idx > 0 ? (
          <Button
            title="Fill this first"
            kind="secondary"
            accessibilityLabel={`Move ${it.name} to the top of your list`}
            onPress={() => {
              dispatch({ type: 'moveItemToTop', id: it.id });
              setNote(null);
            }}
            style={{ minHeight: 52 }}
          />
        ) : null}

        <Tile style={{ gap: 10 }}>
          <Text style={styles.h2}>What it is</Text>
          {facts.length ? (
            <View style={styles.facts}>
              {facts.map((f) => (
                <View key={f.k} style={styles.fact}>
                  <Label>{f.k}</Label>
                  <Text style={styles.factText} numberOfLines={2}>
                    {f.v}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {d.about ? <Text style={styles.about}>{d.about}</Text> : null}
          {!facts.length && !d.about ? (
            <Text style={styles.about}>Paste its link in Edit and the store fills this in for you.</Text>
          ) : null}
        </Tile>

        <Tile style={{ gap: 10 }}>
          <Text style={styles.h2}>Where to get it</Text>
          {it.link ? <Button title={`Open ${d.store ?? 'store page'}`} onPress={() => open(it.link!)} style={{ minHeight: 52 }} /> : null}
          <Label>Compare prices</Label>
          <View style={styles.chips}>
            {shopLinks([d.brand && !it.name.toLowerCase().includes(d.brand.toLowerCase()) ? d.brand : '', it.name].join(' ')).map((s) => (
              <Pressable
                key={s.label}
                accessibilityRole="link"
                accessibilityLabel={`Search ${s.label} for ${it.name}`}
                onPress={() => open(s.url)}
                style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.chipText}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
          {note ? <Label>{note}</Label> : null}
        </Tile>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 18, gap: 14, maxWidth: 430, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balance: { alignItems: 'center', gap: 6, paddingVertical: 4 },
  balanceName: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  big: { fontFamily: fonts.extrabold, fontSize: 56, letterSpacing: -2, lineHeight: 62, color: colors.ink },
  amount: { fontFamily: fonts.semibold, fontSize: 16, color: colors.sub, marginBottom: 6 },
  h2: { fontFamily: fonts.extrabold, fontSize: 18, letterSpacing: -0.3, color: colors.ink },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: { backgroundColor: colors.card, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12, minWidth: '30%', flexGrow: 1 },
  factText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 2 },
  about: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.sub },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.card },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  gone: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: colors.bg },
  goneText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'center' },
});
