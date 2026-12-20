import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FillPhoto } from '../components/FillPhoto';
import { ShareCardButton } from '../components/ShareCard';
import { BackButton } from '../components/Page';
import { Button, CircleAction, Icon, type IconName, Label, PillBar, PillIcon, Segmented, Tile } from '../components/ui';
import { allocate, formatMoney, hoursLeft, shiftEarnedCents } from '../lib/money';
import { shopLinks } from '../lib/productPage';
import { useAppStore, useTicker } from '../store/AppStore';
import { colors, fonts } from '../theme';

type Mode = 'money' | 'pct' | 'hours';
const VIEWS: readonly Mode[] = ['money', 'pct', 'hours'];

function Tag({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.tag}>
      <Icon name={icon} size={18} />
      <Text style={styles.tagText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** One wish in full: the photo filling up, what it is, and where to get it. */
export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);
  const [view, setView] = useState<Mode>('money');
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
  const hrs = hoursLeft(it.priceCents - it.gotCents, state.settings);
  const hoursLabel = it.pct >= 100 ? '0 hrs' : hrs === null ? '–' : `${hrs} hrs`;
  const addedOn = new Date(it.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const facts = [d.brand && { k: 'Brand', v: d.brand }, d.kind && { k: 'Type', v: d.kind }, d.store && { k: 'Sold at', v: d.store }].filter(
    (x): x is { k: string; v: string } => !!x,
  );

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

        <View style={styles.head}>
          {it.imageUri ? (
            <Image source={{ uri: it.imageUri }} style={styles.headAvatar} contentFit="cover" />
          ) : (
            <View style={[styles.headAvatar, styles.headEmpty]}>
              <Text style={styles.headLetter}>{it.name.slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={styles.name} numberOfLines={2}>
              {it.name}
            </Text>
            <Text style={styles.sub}>{idx === 0 ? 'Up next' : `#${idx + 1} on your list`}</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags} style={{ marginHorizontal: -20 }}>
          <Tag icon="pricetag-outline" text={formatMoney(it.priceCents, { whole: true })} />
          {d.store ? <Tag icon="storefront-outline" text={d.store} /> : null}
          {d.brand ? <Tag icon="ribbon-outline" text={d.brand} /> : null}
          {d.kind ? <Tag icon="shapes-outline" text={d.kind} /> : null}
        </ScrollView>

        <View>
          <Text style={styles.big} accessibilityLabel={view === 'hours' ? undefined : `${formatMoney(it.gotCents)} already yours`}>
            {view === 'money' ? formatMoney(it.gotCents) : view === 'pct' ? `${it.pct}%` : hoursLabel}
          </Text>
          <Text style={styles.gain}>
            ▲ {it.pct}% yours ▪ {formatMoney(Math.max(0, it.priceCents - it.gotCents))} to go
          </Text>
          <Text style={styles.when}>{it.pct >= 100 ? 'All yours. Go get it.' : `On your list since ${addedOn}`}</Text>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel={`${it.name}, ${it.pct}% yours`} onPress={() => setView('pct')}>
          <FillPhoto itemKey={it.id} uri={it.imageUri} name={it.name} price={formatMoney(it.priceCents, { whole: true })} pct={it.pct} height={260} bare />
        </Pressable>

        <Segmented
          options={VIEWS}
          value={view}
          onChange={setView}
          format={(v) => (v === 'money' ? '$' : v === 'pct' ? '%' : 'Hours')}
        />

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
          <CircleAction icon="create-outline" label="Edit" onPress={() => router.push({ pathname: '/edit-item', params: { id: it.id } })} />
        </View>

        {it.pct >= 100 ? <ShareCardButton item={it} settings={state.settings} /> : null}

        <Tile style={{ gap: 10, backgroundColor: colors.card }}>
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

        <Tile style={{ gap: 10, backgroundColor: colors.card }}>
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
  body: { paddingHorizontal: 20, gap: 20, maxWidth: 430, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  headAvatar: { width: 66, height: 66, borderRadius: 33 },
  headEmpty: { backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  headLetter: { fontFamily: fonts.extrabold, fontSize: 28, color: '#fff' },
  name: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.6, color: colors.ink },
  sub: { fontFamily: fonts.medium, fontSize: 16, color: colors.sub, marginTop: 2 },
  tags: { gap: 8, paddingHorizontal: 20 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.soft },
  tagText: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink, maxWidth: 180 },
  big: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1.4, color: colors.ink },
  gain: { fontFamily: fonts.semibold, fontSize: 18, color: colors.plus, marginTop: 2 },
  when: { fontFamily: fonts.medium, fontSize: 16, color: colors.sub, marginTop: 8 },
  circles: { flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: 8 },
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
