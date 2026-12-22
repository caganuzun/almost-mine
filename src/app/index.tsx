import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing, HowItWorks } from '../components/Drawing';
import { FillPhoto } from '../components/FillPhoto';
import { FLOATING_BAR_SPACE, FloatingBar } from '../components/FloatingBar';
import { NotifyOffer } from '../components/Notifications';
import { PlusTag, SpareMoney } from '../components/PlusMoments';
import { ShareCardButton } from '../components/ShareCard';
import { Button, Icon, PlusPill } from '../components/ui';
import { boughtToast, progressLine } from '../lib/copy';
import { allocate, formatMoney, shiftEarnedCents, spareCents, startOfDay, wholeDollars } from '../lib/money';
import { formatTimer } from '../lib/shiftLength';
import { addNeedsPlus } from '../lib/plus';
import type { SymbolName } from '../lib/symbols';
import { useAccount } from '../store/Account';
import { useAppStore, useTicker } from '../store/AppStore';
import { useToast } from '../store/toast';
import { colors, fonts, radius } from '../theme';

/** Everything on this screen except the photo, so the photo takes the rest and nothing needs scrolling. */
const AROUND_PHOTO = 462;

/** One picture that fills up and one big button. Everything else lives a tap away. */
export default function Home() {
  const { state, dispatch, ready } = useAppStore();
  const account = useAccount();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const now = useTicker(!!state.activeShift);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [toast, flash] = useToast();

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const alloc = useMemo(() => allocate(state.poolCents + live, state.items), [state.poolCents, live, state.items]);
  const top = alloc[0];
  const shown = alloc.find((a) => a.id === pickedId) ?? top;

  const today = useMemo(() => {
    const from = startOfDay(now);
    return state.shifts.filter((s) => s.endedAt >= from).reduce((sum, s) => sum + s.earnedCents, 0) + live;
  }, [state.shifts, live, now]);

  function toggleShift() {
    if (state.activeShift) {
      // Lets the user check the time (or drop an accidental timer) before saving.
      router.push('/end-shift');
    } else {
      // Confirm today's pay and how long the shift runs, so the timer can stop by itself.
      router.push('/start-shift');
    }
  }

  // More than one item is a Plus feature, so "+" shows Plus once the free list is full.
  function addItem() {
    if (addNeedsPlus(state.items.length)) router.push({ pathname: '/plus', params: { from: 'add' } });
    else router.push('/add-item');
  }

  function bought() {
    if (!shown) return;
    dispatch({ type: 'markBought', id: shown.id, now: Date.now() });
    flash(boughtToast(shown.name, state.items.find((i) => i.id !== shown.id)?.name));
    setPickedId(null);
  }

  if (!ready || !account.ready) return null;
  if (!account.session && !account.skipped) return <Redirect href="/sign-in" />;
  if (!state.onboarded) return <Redirect href="/welcome" />;

  const spare = spareCents(state.poolCents + live, state.items);
  const full = !!shown && shown.pct >= 100;
  const photoH = Math.max(win.height < 620 ? 120 : 210, Math.min(420, win.height - insets.top - insets.bottom - AROUND_PHOTO - (full ? 90 : 0)));

  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + FLOATING_BAR_SPACE }]}>
        {shown ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stripWrap} contentContainerStyle={styles.strip}>
              {alloc.map((it, i) => {
                const on = it.id === shown.id;
                return (
                  <Pressable
                    key={it.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`Show ${it.name}, ${it.pct}% yours`}
                    onPress={() => setPickedId(it.id)}
                    style={[styles.thumb, on && styles.thumbOn]}
                  >
                    {it.imageUri ? (
                      <Image source={{ uri: it.imageUri }} style={styles.thumbImg} contentFit="cover" />
                    ) : (
                      <View style={[styles.thumbImg, styles.thumbEmpty, { backgroundColor: colors.tints[i % colors.tints.length] }]}>
                        <Text style={styles.thumbLetter}>{it.name.slice(0, 1).toUpperCase()}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
              <Pressable accessibilityRole="button" accessibilityLabel="Add something you want" onPress={addItem} style={styles.thumb}>
                <View style={[styles.thumbImg, styles.thumbEmpty, { backgroundColor: colors.soft }]}>
                  <Icon name="add" size={30} color={colors.blue} />
                </View>
                {addNeedsPlus(state.items.length) ? <PlusTag /> : null}
              </Pressable>
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${shown.name}, ${shown.pct}% yours`}
              onPress={() => router.push({ pathname: '/item', params: { id: shown.id } })}
              style={({ pressed }) => pressed && { opacity: 0.92 }}
            >
              <FillPhoto itemKey={shown.id} uri={shown.imageUri} name={shown.name} pct={shown.pct} height={photoH} />
              {today > 0 && !state.activeShift && !full ? (
                <View style={styles.today}>
                  <PlusPill>{`+${formatMoney(today)} today`}</PlusPill>
                </View>
              ) : null}
            </Pressable>

            <View style={styles.words}>
              <View style={styles.nameRow}>
                <Text accessibilityRole="header" style={styles.name} numberOfLines={1}>
                  {shown.name}
                </Text>
                <Text style={styles.money}>
                  {wholeDollars(shown.gotCents)}
                  <Text style={styles.of}> of {formatMoney(shown.priceCents, { whole: true })}</Text>
                </Text>
              </View>
              <Text style={styles.line} numberOfLines={2}>
                {progressLine(shown.pct, shown.name, shown.id === top?.id ? state.lastSpendLabel : null)}
              </Text>
            </View>

            {full ? (
              <Pressable accessibilityRole="button" onPress={bought} style={({ pressed }) => [styles.work, styles.got, pressed && { opacity: 0.85 }]}>
                <Drawing name="gift" size={46} />
                <Text style={[styles.workText, { color: colors.ink }]}>I got it!</Text>
              </Pressable>
            ) : null}
            {full && spare >= 100 ? <SpareMoney cents={spare} onPress={addItem} /> : null}
            {full ? <ShareCardButton item={shown} settings={state.settings} /> : null}
          </>
        ) : (
          <View style={styles.empty}>
            <HowItWorks />
            <Text accessibilityRole="header" style={styles.emptyTitle}>
              What do you want?
            </Text>
            <Button title="Pick something" onPress={() => router.push('/add-item')} style={{ alignSelf: 'stretch', minHeight: 66 }} />
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state.activeShift ? `Stop work. ${formatMoney(live)} so far` : 'Start work'}
          onPress={toggleShift}
          style={({ pressed }) => [styles.work, !!state.activeShift && { backgroundColor: colors.teal }, pressed && { opacity: 0.85 }]}
        >
          <Icon name={state.activeShift ? 'stop' : 'play'} size={32} color="#fff" />
          <Text style={styles.workText}>{state.activeShift ? 'Stop' : 'Start work'}</Text>
          {state.activeShift ? (
            <View style={styles.live}>
              <Drawing name="coin" size={30} />
              <View>
                <Text style={styles.liveText}>+{formatMoney(live)}</Text>
                {/* Ticks every second, so it is clear the timer runs before the first cent lands. */}
                <Text style={styles.clock}>{formatTimer(now - state.activeShift.startedAt)}</Text>
              </View>
            </View>
          ) : null}
        </Pressable>

        <NotifyOffer onShift={!!state.activeShift} hasItem={!!top && top.pct < 100} />

        <View style={styles.pair}>
          <PictureButton symbol="spend" label="I spent" onPress={() => router.push('/log-spend')} />
          <PictureButton symbol="save" label="I saved" onPress={() => router.push('/log-skip')} />
        </View>
      </ScrollView>

      {toast && (
        <View style={[styles.toast, { bottom: insets.bottom + FLOATING_BAR_SPACE }]} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
      <FloatingBar />
    </View>
  );
}

function PictureButton({ symbol, label, onPress }: { symbol: SymbolName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.picture, pressed && { opacity: 0.75 }]}
    >
      <Drawing name={symbol} size={44} />
      <Text style={styles.pictureText} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center', flexGrow: 1 },
  stripWrap: { marginHorizontal: -20, flexGrow: 0 },
  strip: { paddingHorizontal: 20, gap: 8 },
  thumb: { borderRadius: 24, borderWidth: 3, borderColor: 'transparent', padding: 3 },
  thumbOn: { borderColor: colors.blue },
  thumbImg: { width: 54, height: 54, borderRadius: 18 },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  thumbLetter: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.blue },
  today: { position: 'absolute', left: 12, top: 12 },
  words: { gap: 2, paddingHorizontal: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  name: { flex: 1, fontFamily: fonts.extrabold, fontSize: 25, lineHeight: 32, letterSpacing: -0.7, color: colors.ink },
  money: { fontFamily: fonts.extrabold, fontSize: 25, lineHeight: 32, letterSpacing: -0.7, color: colors.ink },
  of: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: 0, color: colors.sub },
  line: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.sub },
  work: {
    minHeight: 76,
    borderRadius: radius.photo,
    paddingHorizontal: 22,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  got: { backgroundColor: colors.mintStrong },
  workText: { fontFamily: fonts.extrabold, fontSize: 25, letterSpacing: -0.6, color: '#fff' },
  live: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 },
  clock: { fontFamily: fonts.semibold, fontSize: 14, color: colors.mint, textAlign: 'right', fontVariant: ['tabular-nums'] },
  liveText: { fontFamily: fonts.extrabold, fontSize: 25, letterSpacing: -0.6, color: '#fff', fontVariant: ['tabular-nums'] },
  pair: { flexDirection: 'row', gap: 12 },
  picture: {
    flex: 1,
    minHeight: 72,
    borderRadius: 26,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pictureText: { flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 21, color: colors.ink },
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 22, paddingVertical: 40 },
  emptyTitle: { fontFamily: fonts.extrabold, fontSize: 32, letterSpacing: -1, color: colors.ink, textAlign: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: colors.navy,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  toastText: { fontFamily: fonts.semibold, color: '#fff', fontSize: 15 },
});
