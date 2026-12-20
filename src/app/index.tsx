import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FillPhoto } from '../components/FillPhoto';
import { FLOATING_BAR_SPACE, FloatingBar } from '../components/FloatingBar';
import { NotifyOffer } from '../components/Notifications';
import { ShareCardButton } from '../components/ShareCard';
import { Button, CircleAction, Icon, PillAvatar, PillBar, PillIcon, PlusPill } from '../components/ui';
import { boughtToast, progressLine } from '../lib/copy';
import { allocate, formatMoney, hoursLeft, shiftEarnedCents, startOfDay } from '../lib/money';
import { addNeedsPlus } from '../lib/plus';
import type { Allocation } from '../lib/types';
import { useAccount } from '../store/Account';
import { useAppStore, useTicker } from '../store/AppStore';
import { useToast } from '../store/toast';
import { colors, fonts } from '../theme';

export default function Home() {
  const { state, dispatch, ready } = useAppStore();
  const account = useAccount();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);
  const [showHours, setShowHours] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [toast, flash] = useToast();
  // Where the big card ends in the scroll content; past it, today's total moves to the top right.
  const [cardEnd, setCardEnd] = useState<number | null>(null);
  const [innerY, setInnerY] = useState(0);
  const [pastCard, setPastCard] = useState(false);

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const alloc = useMemo(() => allocate(state.poolCents + live, state.items), [state.poolCents, live, state.items]);
  const top = alloc[0];
  const shown = alloc.find((a) => a.id === pickedId) ?? top;
  const shownIndex = shown ? alloc.indexOf(shown) : -1;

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
    if (!top) return;
    dispatch({ type: 'markBought', id: top.id, now: Date.now() });
    flash(boughtToast(top.name, state.items[1]?.name));
  }

  if (!ready || !account.ready) return null;
  if (!account.session && !account.skipped) return <Redirect href="/sign-in" />;
  if (!state.onboarded) return <Redirect href="/welcome" />;

  const openItem = (it: Allocation) => router.push({ pathname: '/item', params: { id: it.id } });
  const hours = shown ? hoursLeft(shown.priceCents - shown.gotCents, state.settings) : null;
  const initial = (account.session?.user?.email ?? 'A').slice(0, 1).toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: colors.sheet }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        style={{ flex: 1 }}
        scrollEventThrottle={32}
        onScroll={(e) => setPastCard(cardEnd !== null && e.nativeEvent.contentOffset.y > innerY + cardEnd)}
      >
        {/* Top panel: pills, item strip, the big card and the round actions. */}
        <View style={[styles.panelTop, { paddingTop: insets.top + 10 }]}>
          <View style={styles.inner}>
            <View style={styles.pills}>
              <PillBar>
                <PillIcon
                  icon={showHours ? 'eye-off-outline' : 'eye-outline'}
                  label={showHours ? 'Show money' : 'Show work hours still to go'}
                  onPress={() => setShowHours((v) => !v)}
                />
                <PillIcon icon="add" label="Add item" onPress={addItem} />
              </PillBar>
              <PillBar>
                <PillIcon icon="time-outline" label="History" onPress={() => router.navigate('/history')} />
                <PillAvatar label="Settings and account" letter={initial} onPress={() => router.navigate('/settings')} />
              </PillBar>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
            {alloc.map((it, i) => {
              const on = i === shownIndex;
              return (
                <Pressable
                  key={it.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Show ${it.name}`}
                  onPress={() => (on ? openItem(it) : setPickedId(it.id))}
                  style={on ? styles.tabOn : styles.tabOff}
                >
                  <View style={[on ? styles.tileOn : styles.tile, { backgroundColor: colors.tints[i % colors.tints.length] }]}>
                    {it.imageUri ? (
                      <Image source={{ uri: it.imageUri }} style={styles.tileImg} contentFit="cover" />
                    ) : (
                      <Text style={[styles.tileLetter, on && { fontSize: 30 }]}>{it.name.slice(0, 1).toUpperCase()}</Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add item"
              onPress={addItem}
              style={styles.tabOff}
            >
              <View style={[styles.tile, { backgroundColor: colors.soft }]}>
                <Icon name="add" size={26} color={colors.blue} />
              </View>
            </Pressable>
          </ScrollView>

          <View style={styles.inner} onLayout={(e) => setInnerY(e.nativeEvent.layout.y)}>
            {shown ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${shown.name}`}
                onPress={() => openItem(shown)}
                onLayout={(e) => setCardEnd(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
                style={({ pressed }) => [styles.card, shownIndex === 0 && { borderTopLeftRadius: 10 }, pressed && { opacity: 0.9 }]}
              >
                <View style={styles.cardText}>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {shown.name}
                  </Text>
                  <Text
                    style={styles.big}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    accessibilityLabel={showHours ? undefined : `${formatMoney(shown.gotCents)} already yours`}
                  >
                    {showHours ? (hours === null ? '–' : `${hours} hrs`) : formatMoney(shown.gotCents)}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {showHours ? 'of work to go' : `${shown.pct}% yours`}
                  </Text>
                  {state.activeShift ? (
                    <View style={{ alignSelf: 'flex-start', marginTop: 10 }}>
                      <PlusPill>+{formatMoney(live)} on shift</PlusPill>
                    </View>
                  ) : null}
                </View>
                <View style={styles.cardPhoto}>
                  <FillPhoto
                    itemKey={shown.id}
                    uri={shown.imageUri}
                    name={shown.name}
                    price={formatMoney(shown.priceCents, { whole: true })}
                    pct={shown.pct}
                    height={124}
                    rounded={22}
                    bare
                  />
                  <View style={styles.pricePill}>
                    <Text style={styles.priceText}>{formatMoney(shown.priceCents, { whole: true })}</Text>
                  </View>
                </View>
              </Pressable>
            ) : (
              <View style={[styles.card, styles.empty]}>
                <Text accessibilityRole="header" style={styles.emptyTitle}>
                  Nothing on your list yet.
                </Text>
                <Text style={styles.cardSub}>What would you buy with your next paycheck?</Text>
                <Button title="Add something you want" onPress={() => router.push('/add-item')} style={{ alignSelf: 'stretch', marginTop: 14 }} />
              </View>
            )}

            <View style={styles.circles}>
              <CircleAction
                icon={state.activeShift ? 'stop' : 'play'}
                label={state.activeShift ? 'End shift' : 'Start'}
                accessibilityLabel={state.activeShift ? 'End shift' : 'Start shift'}
                live={!!state.activeShift}
                onPress={toggleShift}
              />
              <CircleAction icon="bag-handle-outline" label="Spend" accessibilityLabel="Log spend" onPress={() => router.push('/log-spend')} />
              <CircleAction icon="hand-left-outline" label="Skipped" accessibilityLabel="I skipped it" onPress={() => router.push('/log-skip')} />
              <CircleAction icon="calendar-outline" label="Past" accessibilityLabel="Add past shift" onPress={() => router.push('/log-shift')} />
            </View>
          </View>
        </View>

        {/* Bottom panel: the list, like a transactions list. */}
        <View style={[styles.panelBottom, { paddingBottom: insets.bottom + FLOATING_BAR_SPACE }]}>
          <View style={styles.inner}>
            <View style={styles.hd}>
              <Text accessibilityRole="header" style={styles.h2}>
                Your list
              </Text>
            </View>

            {alloc.length === 0 ? <Text style={styles.rowSub}>Things you add show up here, in the order they fill.</Text> : null}

            {alloc.map((it, i) => (
              <Fragment key={it.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${it.name}, ${it.pct}% yours`}
                  onPress={() => openItem(it)}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
                >
                  {it.imageUri ? (
                    <Image source={{ uri: it.imageUri }} style={styles.avatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.avatar, styles.avatarEmpty]}>
                      <Text style={styles.avatarText}>{it.name.slice(0, 1).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {it.name}
                    </Text>
                    <Text style={styles.rowSub}>{i === 0 ? `Up next · ${it.pct}%` : `${it.pct}%`}</Text>
                  </View>
                  {it.pct >= 100 ? (
                    <PlusPill>{formatMoney(it.priceCents, { whole: true })}</PlusPill>
                  ) : (
                    <Text style={styles.rowAmount}>{formatMoney(it.priceCents, { whole: true })}</Text>
                  )}
                </Pressable>

                {i === 0 && top ? (
                  <View style={styles.promo}>
                    <Text style={styles.promoTitle}>{progressLine(top.pct, top.name, state.lastSpendLabel)}</Text>
                    <Text style={styles.promoSub}>
                      {top.pct >= 100
                        ? 'Go get it. Then tap below and the next thing starts filling.'
                        : `${formatMoney(Math.max(0, top.priceCents - top.gotCents))} to go on ${top.name}.`}
                    </Text>
                    {top.pct >= 100 ? (
                      <View style={styles.promoActions}>
                        <Pressable accessibilityRole="button" onPress={bought} style={styles.promoBtn}>
                          <Text style={styles.promoBtnText}>I bought it</Text>
                        </Pressable>
                        <ShareCardButton item={top} settings={state.settings} style={{ minHeight: 44 }} />
                      </View>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setShowHours((v) => !v)}
                        style={styles.promoBtn}
                      >
                        <Text style={styles.promoBtnText}>{showHours ? 'Show money' : 'See hours to go'}</Text>
                      </Pressable>
                    )}
                  </View>
                ) : null}
              </Fragment>
            ))}

            <View style={{ marginTop: 16 }}>
              <NotifyOffer onShift={!!state.activeShift} hasItem={!!top && top.pct < 100} />
            </View>
          </View>
        </View>
      </ScrollView>

      {today > 0 && pastCard ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${formatMoney(today)} earned today. Open history`}
          onPress={() => router.navigate('/history')}
          style={[styles.todayFloat, { top: insets.top + 10 }]}
        >
          <PlusPill>{`+${formatMoney(today)} today`}</PlusPill>
        </Pressable>
      ) : null}

      {toast && (
        <View style={[styles.toast, { bottom: insets.bottom + FLOATING_BAR_SPACE }]} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
      <FloatingBar />
    </View>
  );
}

const TILE = 48;
const TILE_ON = 66;

const styles = StyleSheet.create({
  inner: { paddingHorizontal: 20, maxWidth: 480, width: '100%', alignSelf: 'center' },
  // One continuous sheet: the list follows the round actions with no gap.
  panelTop: { backgroundColor: colors.sheet, paddingBottom: 8 },
  panelBottom: { backgroundColor: colors.sheet, flexGrow: 1, paddingTop: 22 },
  todayFloat: {
    position: 'absolute',
    right: 20,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pills: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginBottom: 16 },
  strip: { paddingHorizontal: 20, alignItems: 'flex-end', gap: 10 },
  tabOn: {
    backgroundColor: colors.card,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 0,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  tabOff: { paddingBottom: 12 },
  tile: { width: TILE, height: TILE, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tileOn: { width: TILE_ON, height: TILE_ON, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tileImg: { width: '100%', height: '100%' },
  tileLetter: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.blue },
  card: { backgroundColor: colors.card, borderRadius: 30, padding: 12, paddingLeft: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardText: { flex: 1, paddingVertical: 8 },
  cardName: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  big: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 46, letterSpacing: -1.4, color: colors.ink, marginTop: 6 },
  cardSub: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink, marginTop: 4 },
  cardPhoto: { width: 124 },
  pricePill: { position: 'absolute', right: 8, bottom: 8, backgroundColor: colors.blue, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  priceText: { fontFamily: fonts.bold, fontSize: 13, color: '#fff' },
  empty: { padding: 24, alignItems: 'center', gap: 6, minHeight: 220, justifyContent: 'center' },
  emptyTitle: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: -0.5, color: colors.ink, textAlign: 'center' },
  circles: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22 },
  hd: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  h2: { fontFamily: fonts.bold, fontSize: 25, letterSpacing: -0.6, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 10, minHeight: 68 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarEmpty: { backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 22, color: '#fff' },
  rowName: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  rowSub: { fontFamily: fonts.medium, fontSize: 15, color: colors.sub, marginTop: 2 },
  rowAmount: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  promo: { backgroundColor: colors.dark, borderRadius: 30, padding: 22, gap: 8, marginVertical: 8 },
  promoTitle: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.4, color: '#fff' },
  promoSub: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: '#E9E6E0' },
  promoActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  promoBtn: {
    alignSelf: 'flex-start',
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: colors.mintStrong,
    justifyContent: 'center',
    marginTop: 6,
  },
  promoBtnText: { fontFamily: fonts.bold, fontSize: 17, color: '#0C2A28' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: colors.navy,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  toastText: { fontFamily: fonts.semibold, color: '#fff', fontSize: 15 },
});
