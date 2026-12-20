import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FillPhoto } from '../components/FillPhoto';
import { FLOATING_BAR_SPACE, FloatingBar } from '../components/FloatingBar';
import { NotifyOffer } from '../components/Notifications';
import { ShareCardButton } from '../components/ShareCard';
import { Button, Chip, CircleAction, Icon, Label, PillBar, PillIcon, PlusPill, ui } from '../components/ui';
import { boughtToast, progressLine } from '../lib/copy';
import { allocate, formatMoney, hoursLeft, shiftEarnedCents, startOfDay } from '../lib/money';
import { useAccount } from '../store/Account';
import { useAppStore, useTicker } from '../store/AppStore';
import { useToast } from '../store/toast';
import { colors, fonts, radius } from '../theme';

export default function Home() {
  const { state, dispatch, ready } = useAppStore();
  const account = useAccount();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);
  const [showHours, setShowHours] = useState(false);
  const [toast, flash] = useToast();

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const alloc = useMemo(() => allocate(state.poolCents + live, state.items), [state.poolCents, live, state.items]);
  const top = alloc[0];

  const today = useMemo(() => {
    const from = startOfDay(now);
    return state.shifts.filter((s) => s.endedAt >= from).reduce((sum, s) => sum + s.earnedCents, 0) + live;
  }, [state.shifts, live, now]);

  function toggleShift() {
    if (state.activeShift) {
      // Lets the user check the time (or drop an accidental timer) before saving.
      router.push('/end-shift');
    } else {
      dispatch({ type: 'startShift', now: Date.now() });
    }
  }

  function bought() {
    if (!top) return;
    dispatch({ type: 'markBought', id: top.id, now: Date.now() });
    flash(boughtToast(top.name, state.items[1]?.name));
  }

  if (!ready || !account.ready) return null;
  if (!account.session && !account.skipped) return <Redirect href="/sign-in" />;
  if (!state.onboarded) return <Redirect href="/welcome" />;

  const hours = top ? hoursLeft(top.priceCents - top.gotCents, state.settings) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 10 }}
        style={{ flex: 1 }}
      >
        <View style={styles.app}>
          <View style={styles.top}>
            <Text accessibilityRole="header" style={styles.h1}>
              Almost Mine
            </Text>
            <PillBar>
              <PillIcon
                icon={showHours ? 'eye-off-outline' : 'eye-outline'}
                label={showHours ? 'Hide work hours still to go' : 'Show work hours still to go'}
                onPress={() => setShowHours((v) => !v)}
              />
              <PillIcon icon="add" label="Add item" onPress={() => router.push('/add-item')} />
            </PillBar>
          </View>

          {state.activeShift && (
            <View style={styles.live} accessible accessibilityLabel={`On shift. ${formatMoney(live)} to your wants so far.`}>
              <View style={{ gap: 2 }}>
                <Text style={[ui.label, { color: colors.blueSub }]}>
                  <Text style={{ color: colors.live }}>● </Text>On shift
                </Text>
                <Text style={[ui.num, { color: '#fff', fontSize: 30 }]}>+{formatMoney(live)}</Text>
              </View>
              <Text style={[ui.label, { color: colors.blueSub, textAlign: 'right' }]}>
                to your wants{'\n'}
                {state.activeShift.sharePct}% of {formatMoney(state.activeShift.hourlyCents, { whole: true })}/hr
              </Text>
            </View>
          )}

          {top ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${top.name}`}
                onPress={() => router.push({ pathname: '/item', params: { id: top.id } })}
              >
                <FillPhoto itemKey={top.id} uri={top.imageUri} name={top.name} price={formatMoney(top.priceCents, { whole: true })} pct={top.pct} />
              </Pressable>

              <View style={styles.balance}>
                <Text style={styles.balanceName} numberOfLines={1}>
                  Already yours
                </Text>
                <Text style={styles.big} accessibilityLabel={`${top.pct} percent`}>
                  {top.pct}%
                </Text>
                <View style={styles.amountRow}>
                  <Text style={styles.amount}>
                    {formatMoney(top.gotCents)} of {formatMoney(top.priceCents, { whole: true })}
                  </Text>
                  {today > 0 ? <PlusPill>+{formatMoney(today)} today</PlusPill> : null}
                </View>
                {showHours ? (
                  <Text style={styles.hours}>{hours === null ? 'Add your pay to see hours' : `${hours} hrs of work to go`}</Text>
                ) : null}
              </View>
            </>
          ) : (
            <View style={styles.empty}>
              <Text accessibilityRole="header" style={styles.msg}>
                Nothing on your list yet.
              </Text>
              <Label>What would you buy with your next paycheck?</Label>
              <Button title="Add something you want" onPress={() => router.push('/add-item')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
            </View>
          )}

          <View style={styles.circles}>
            <CircleAction
              icon={state.activeShift ? 'stop' : 'play'}
              label={state.activeShift ? 'End shift' : 'Start shift'}
              live={!!state.activeShift}
              onPress={toggleShift}
            />
            <CircleAction icon="bag-handle-outline" label="Spend" accessibilityLabel="Log spend" onPress={() => router.push('/log-spend')} />
            <CircleAction icon="hand-left-outline" label="Skipped" accessibilityLabel="I skipped it" onPress={() => router.push('/log-skip')} />
            {!state.activeShift && (
              <CircleAction icon="calendar-outline" label="Past shift" accessibilityLabel="Add past shift" onPress={() => router.push('/log-shift')} />
            )}
          </View>

          {top && (
            <View style={[styles.note, top.pct >= 100 && styles.noteDone]}>
              <Text style={styles.msg}>{progressLine(top.pct, top.name, state.lastSpendLabel)}</Text>
              {top.pct >= 100 && (
                <View style={styles.doneActions}>
                  <Button title="I bought it" onPress={bought} style={{ flex: 2 }} />
                  <ShareCardButton item={top} settings={state.settings} style={{ flex: 1 }} />
                </View>
              )}
            </View>
          )}

          <NotifyOffer onShift={!!state.activeShift} hasItem={!!top && top.pct < 100} />
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + FLOATING_BAR_SPACE }]}>
          <View style={styles.sheetInner}>
            <View style={styles.hd}>
              <Text accessibilityRole="header" style={styles.h2}>
                Your list
              </Text>
              <Chip title="Add" icon="add" onPress={() => router.push('/add-item')} />
            </View>

            {alloc.length === 0 ? <Text style={styles.sheetEmpty}>Things you add show up here, in the order they fill.</Text> : null}

            {alloc.map((it, i) => (
              <View key={it.id} style={[styles.qrow, i > 0 && styles.qline]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${it.name}`}
                  onPress={() => router.push({ pathname: '/item', params: { id: it.id } })}
                  style={({ pressed }) => [styles.qmain, pressed && { opacity: 0.7 }]}
                >
                  {it.imageUri ? (
                    <Image source={{ uri: it.imageUri }} style={styles.thumb} contentFit="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.thumbEmpty]}>
                      <Text style={styles.thumbText}>{it.name.slice(0, 1).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.qname} numberOfLines={1}>
                      {it.name}
                    </Text>
                    <Label>{formatMoney(it.priceCents, { whole: true })}</Label>
                  </View>
                  {it.pct >= 100 ? <PlusPill>{it.pct}%</PlusPill> : <Text style={styles.qpct}>{it.pct}%</Text>}
                </Pressable>
                <View style={styles.moves}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${it.name} up`}
                    disabled={i === 0}
                    onPress={() => dispatch({ type: 'moveItem', id: it.id, delta: -1 })}
                    style={[styles.mini, i === 0 && { opacity: 0.3 }]}
                  >
                    <Icon name="chevron-up" size={18} color={colors.blue} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${it.name} down`}
                    disabled={i === alloc.length - 1}
                    onPress={() => dispatch({ type: 'moveItem', id: it.id, delta: 1 })}
                    style={[styles.mini, i === alloc.length - 1 && { opacity: 0.3 }]}
                  >
                    <Icon name="chevron-down" size={18} color={colors.blue} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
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

const styles = StyleSheet.create({
  app: { paddingHorizontal: 18, gap: 18, paddingBottom: 28, maxWidth: 460, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h1: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.6, color: colors.ink },
  live: {
    backgroundColor: colors.blue,
    borderRadius: radius.tile,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balance: { alignItems: 'center', gap: 4, paddingTop: 2 },
  balanceName: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  big: { fontFamily: fonts.extrabold, fontSize: 64, letterSpacing: -2.5, color: colors.ink, lineHeight: 70 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  amount: { fontFamily: fonts.semibold, fontSize: 16, color: colors.sub },
  hours: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue, marginTop: 4 },
  circles: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 4 },
  note: { backgroundColor: colors.mint, borderRadius: radius.tile, paddingVertical: 18, paddingHorizontal: 20 },
  noteDone: { backgroundColor: colors.mint },
  msg: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 26, color: colors.ink, letterSpacing: -0.2 },
  empty: {
    borderRadius: radius.photo,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 6,
    minHeight: 260,
  },
  doneActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  sheet: {
    backgroundColor: colors.sheet,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    flexGrow: 1,
    minHeight: 260,
    paddingTop: 26,
  },
  sheetInner: { paddingHorizontal: 18, maxWidth: 460, width: '100%', alignSelf: 'center' },
  hd: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  h2: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.7, color: colors.ink },
  sheetEmpty: { fontFamily: fonts.medium, fontSize: 15, color: colors.sub, paddingVertical: 12 },
  qrow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 },
  qline: { borderTopWidth: 1, borderTopColor: colors.line },
  qmain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  thumb: { width: 56, height: 56, borderRadius: 28 },
  thumbEmpty: { backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  thumbText: { fontFamily: fonts.extrabold, fontSize: 22, color: '#fff' },
  qname: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  qpct: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  moves: { gap: 2 },
  mini: { width: 44, height: 30, borderRadius: 15, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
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
