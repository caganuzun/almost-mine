import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing } from '../components/Drawing';
import { FillPhoto } from '../components/FillPhoto';
import { ShareCardButton } from '../components/ShareCard';
import { BackButton } from '../components/Page';
import { Button, CircleAction, Label, PillBar, PillIcon, Tile } from '../components/ui';
import { allocate, exactPct, formatMoney, gotMoney, hoursLeft, shiftEarnedCents, withTips } from '../lib/money';
import { shopLinks } from '../lib/productPage';
import { useAppStore, useTicker } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

/** One wish in full: the photo filling up, what it is, and where to get it. */
export default function ItemDetail() {
  const colors = useColors();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);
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
  const about = [d.brand, d.kind, d.about].filter(Boolean).join(' · ');
  const hrs = hoursLeft(it.priceCents - it.gotCents, withTips(state.settings, state.shifts));
  function open(url: string) {
    Linking.openURL(url).catch(() => setNote("Couldn't open that link."));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.top}>
          <BackButton />
          <PillBar style={{ height: 52, paddingHorizontal: 4 }}>
            <PillIcon
              icon="create-outline"
              label={`Edit ${it.name}`}
              onPress={() => router.push({ pathname: '/edit-item', params: { id: it.id } })}
            />
          </PillBar>
        </View>

        <FillPhoto itemKey={it.id} uri={it.imageUri} name={it.name} pct={exactPct(it)} height={300} />

        <View>
          <Text accessibilityRole="header" style={styles.name} numberOfLines={2}>
            {it.name}
          </Text>
          <Text style={styles.money}>
            {gotMoney(it.gotCents)}
            <Text style={styles.of}> of {formatMoney(it.priceCents, { whole: true })}</Text>
          </Text>
        </View>

        {it.pct < 100 && hrs !== null ? (
          <View style={styles.hours}>
            <Drawing name="work" size={44} />
            <Text style={styles.hoursText}>
              {hrs} more {hrs === 1 ? 'hour' : 'hours'} of work
            </Text>
          </View>
        ) : null}

        {alloc.length > 1 ? (
          <View style={styles.circles}>
            {idx > 0 ? (
              <CircleAction
                icon="arrow-up"
                label="Fill first"
                accessibilityLabel={`Move ${it.name} to the top of your list`}
                onPress={() => {
                  dispatch({ type: 'moveItemToTop', id: it.id });
                  setNote(null);
                }}
              />
            ) : null}
            {idx < alloc.length - 1 ? (
              <CircleAction
                icon="arrow-down"
                label="Later"
                accessibilityLabel={`Move ${it.name} down the list`}
                onPress={() => dispatch({ type: 'moveItem', id: it.id, delta: 1 })}
              />
            ) : null}
          </View>
        ) : null}

        {it.pct >= 100 ? <ShareCardButton item={it} settings={state.settings} /> : null}

        <Tile style={{ gap: 14, backgroundColor: colors.card }}>
          <View style={styles.storeHead}>
            <Drawing name="store" size={44} />
            <Text style={styles.h2}>Where to get it</Text>
          </View>
          {it.link ? <Button title={`Open ${d.store ?? 'store page'}`} onPress={() => open(it.link!)} style={{ minHeight: 56 }} /> : null}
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

        {about ? <Text style={styles.about}>{about}</Text> : null}
      </ScrollView>
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 20, maxWidth: 430, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  name: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25, color: colors.ink },
  money: { fontFamily: fonts.display, fontSize: 29, lineHeight: 34, color: colors.ink },
  of: { fontFamily: fonts.semibold, fontSize: 20, color: colors.sub },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hoursText: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.ink },
  storeHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circles: { flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: 8 },
  h2: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink },
  about: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.sub },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.button, backgroundColor: colors.soft },
  chipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.blue },
  gone: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: colors.bg },
  goneText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'center' },
}));
