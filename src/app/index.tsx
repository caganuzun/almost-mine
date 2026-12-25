import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing, HowItWorks } from '../components/Drawing';
import { FillPhoto } from '../components/FillPhoto';
import { HomeCardView, useHomeCard } from '../components/HomeCard';
import { PhotoBusy } from '../components/PhotoBusy';
import { TAB_BAR_SPACE, TabBar } from '../components/TabBar';
import { NotifyOffer } from '../components/Notifications';
import { PunchRow } from '../components/PunchRow';
import { PlusTag, SpareMoney } from '../components/PlusMoments';
import { ShareCardButton } from '../components/ShareCard';
import { Button, Icon } from '../components/ui';
import { boughtToast, progressLine, todayLine } from '../lib/copy';
import { allocate, exactPct, formatMoney, gotMoney, shiftEarnedCents, spareCents, startOfDay } from '../lib/money';
import { shareInCoins } from '../lib/onboarding';
import { pickPhoto } from '../lib/pickPhoto';
import { formatTimer } from '../lib/shiftLength';
import { addNeedsPlus } from '../lib/plus';
import type { SymbolName } from '../lib/symbols';
import { useAccount } from '../store/Account';
import { newId, useAppStore, useTicker } from '../store/AppStore';
import { useToast } from '../store/toast';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Everything on this screen except the photo, so the photo takes the rest and nothing needs scrolling. */
const AROUND_PHOTO = 490;
const CARD = 150;

/** One picture that fills up and one big button. Everything else lives a tap away. */
export default function Home() {
  const colors = useColors();
  const styles = useStyles();
  const { state, dispatch, ready } = useAppStore();
  const account = useAccount();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const now = useTicker(!!state.activeShift);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [toast, flash] = useToast();
  const [savingPhoto, setSavingPhoto] = useState(false);
  const card = useHomeCard();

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

  async function addPhoto(id: string) {
    const imageUri = await pickPhoto(newId(), setSavingPhoto);
    if (imageUri) dispatch({ type: 'updateItem', id, changes: { imageUri } });
  }

  function bought() {
    if (!shown) return;
    dispatch({ type: 'markBought', id: shown.id, now: Date.now() });
    flash(boughtToast(shown.name, state.items.find((i) => i.id !== shown.id)?.name));
    setPickedId(null);
  }

  if (!ready || !account.ready) return null;
  if (!state.onboarded) return <Redirect href="/welcome" />;

  const spare = spareCents(state.poolCents + live, state.items);
  const full = !!shown && shown.pct >= 100;
  // One loud button at a time: once the thing is paid for, that is "I got it!".
  const quiet = full || !!state.activeShift;
  const photoH = Math.max(
    win.height < 620 ? 120 : 210,
    Math.min(420, win.height - insets.top - insets.bottom - AROUND_PHOTO - (full ? 90 : 0) - (card ? CARD : 0)),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}>
        {shown ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stripWrap} contentContainerStyle={styles.strip}>
              {alloc.map((it) => {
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
                      <View style={[styles.thumbImg, styles.thumbEmpty]}>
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

            <View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${shown.name}, ${shown.pct}% yours`}
                onPress={() => router.push({ pathname: '/item', params: { id: shown.id } })}
                style={({ pressed }) => [styles.tag, pressed && { opacity: 0.92 }]}
              >
                <FillPhoto itemKey={shown.id} uri={shown.imageUri} name={shown.name} pct={exactPct(shown)} height={photoH} />
                <View style={styles.words}>
                  <View style={styles.priceRow}>
                    <View style={{ flex: 1 }}>
                      <Text accessibilityRole="header" style={styles.name} numberOfLines={1}>
                        {shown.name}
                      </Text>
                      <Text style={styles.line} numberOfLines={2}>
                        {progressLine(shown.pct, shown.name, shown.id === top?.id ? state.lastSpendLabel : null)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.money}>{gotMoney(shown.gotCents)}</Text>
                      <Text style={styles.of}>of {formatMoney(shown.priceCents, { whole: true })}</Text>
                    </View>
                  </View>
                  <PunchRow pct={exactPct(shown)} />
                </View>
              </Pressable>
              {/* Next to the photo's button, not inside it, so each has its own tap. */}
              {shown.imageUri || shown.cloudPhoto ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add a photo of ${shown.name}`}
                  onPress={() => addPhoto(shown.id)}
                  style={({ pressed }) => [styles.addPhoto, { top: photoH - 58 }, pressed && { opacity: 0.8 }]}
                >
                  <Icon name="camera" size={20} color="#14452F" />
                  <Text style={styles.addPhotoText}>Add a photo</Text>
                </Pressable>
              )}
            </View>
            <PhotoBusy visible={savingPhoto} />

            {full ? (
              <Pressable
                accessibilityRole="button"
                onPress={bought}
                style={({ pressed }) => [styles.work, styles.got, pressed && { opacity: 0.85 }]}
              >
                <Text style={[styles.workText, { color: colors.onFill }]}>I got it!</Text>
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

        {card ? <HomeCardView card={card} itemName={top?.name} /> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state.activeShift ? `Clock out. ${formatMoney(live)} so far` : 'Clock in'}
          onPress={toggleShift}
          style={({ pressed }) => [styles.work, quiet && { backgroundColor: state.activeShift ? colors.mint : colors.tile }, pressed && { opacity: 0.85 }]}
        >
          <Icon name={state.activeShift ? 'stop' : 'play'} size={22} color={quiet ? colors.blue : colors.onBlue} />
          <Text style={[styles.workText, quiet && { color: colors.blue }]}>{state.activeShift ? 'Clock out' : 'Clock in'}</Text>
          {state.activeShift ? (
            <View style={styles.live}>
              <Text style={styles.liveText}>+{formatMoney(live)}</Text>
              {/* Ticks every second, so it is clear the timer runs before the first cent lands. */}
              <Text style={styles.clock}>{formatTimer(now - state.activeShift.startedAt)}</Text>
            </View>
          ) : null}
        </Pressable>

        <NotifyOffer onShift={!!state.activeShift} hasItem={!!top && top.pct < 100} />

        <View style={styles.pair}>
          <PictureButton symbol="spend" label="I spent" onPress={() => router.push('/log-spend')} />
          <PictureButton symbol="save" label="I saved" onPress={() => router.push('/log-skip')} />
        </View>
        {today > 0 && !state.activeShift ? <Text style={styles.today}>{todayLine(formatMoney(today))}</Text> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${shareInCoins(state.settings.sharePct)} goes to your list. Change`}
          onPress={() => router.push('/pay')}
          style={styles.share}
        >
          <Drawing name="coin" size={24} />
          <Text style={styles.shareText}>{shareInCoins(state.settings.sharePct)}</Text>
          <Icon name="chevron-forward" size={16} color={colors.sub} />
        </Pressable>
      </ScrollView>

      {toast && (
        <View style={[styles.toast, { bottom: insets.bottom + TAB_BAR_SPACE }]} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
      <TabBar />
    </View>
  );
}

function PictureButton({ symbol, label, onPress }: { symbol: SymbolName; label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.picture, pressed && { opacity: 0.75 }]}
    >
      <Drawing name={symbol} size={34} />
      <Text style={styles.pictureText} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12, maxWidth: 480, width: '100%', alignSelf: 'center', flexGrow: 1 },
  stripWrap: { marginHorizontal: -16, flexGrow: 0 },
  strip: { paddingHorizontal: 16, gap: 8 },
  thumb: { padding: 3, borderRadius: 17, borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.blue },
  thumbImg: { width: 52, height: 46, borderRadius: 12 },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tile },
  thumbLetter: { fontFamily: fonts.display, fontSize: 20, color: colors.blue },
  tag: { gap: 14 },
  words: { gap: 12, paddingHorizontal: 4, paddingBottom: 6 },
  priceRow: { flexDirection: 'row', gap: 12 },
  name: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.ink },
  line: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.sub },
  money: { fontFamily: fonts.display, fontSize: 38, lineHeight: 45, color: colors.blue },
  of: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.sub },
  today: { fontFamily: fonts.bold, fontSize: 17, color: colors.blue, textAlign: 'center' },
  share: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  shareText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  addPhoto: {
    position: 'absolute',
    left: 14,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  addPhotoText: { fontFamily: fonts.bold, fontSize: 16, color: '#14452F' },
  work: {
    minHeight: 62,
    borderRadius: radius.button,
    paddingHorizontal: 18,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  got: { backgroundColor: colors.fill },
  workText: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, color: colors.onBlue },
  live: { marginLeft: 'auto', alignItems: 'flex-end' },
  liveText: { fontFamily: fonts.display, fontSize: 23, lineHeight: 27, color: colors.blue, fontVariant: ['tabular-nums'] },
  clock: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] },
  pair: { flexDirection: 'row', gap: 12 },
  picture: {
    flex: 1,
    minHeight: 60,
    borderRadius: radius.button,
    paddingHorizontal: 12,
    backgroundColor: colors.tile,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pictureText: { flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 21, color: colors.ink },
  empty: { flexGrow: 1, justifyContent: 'center', gap: 22, paddingVertical: 40 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 46, lineHeight: 54, color: colors.blue },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '92%',
    backgroundColor: colors.ink,
    borderRadius: radius.button,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  toastText: { fontFamily: fonts.semibold, color: colors.bg, fontSize: 16 },
}));
