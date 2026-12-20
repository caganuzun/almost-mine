import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FillPhoto } from '../components/FillPhoto';
import { NotifyOffer } from '../components/Notifications';
import { ShareCardButton } from '../components/ShareCard';
import { Button, Label, Tile, ui } from '../components/ui';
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.app, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.top}>
          <Text accessibilityRole="header" style={styles.h1}>
            Almost Mine
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="History"
              onPress={() => router.push('/history')}
              style={styles.icon}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>◷</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              style={styles.icon}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>≡</Text>
            </Pressable>
          </View>
        </View>

        {state.activeShift && (
          <View style={styles.live} accessible accessibilityLabel={`On shift. ${formatMoney(live)} to your wants so far.`}>
            <View>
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
          <View style={styles.grid}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${top.name}`}
              onPress={() => router.push({ pathname: '/item', params: { id: top.id } })}
            >
              <FillPhoto itemKey={top.id} uri={top.imageUri} name={top.name} price={formatMoney(top.priceCents, { whole: true })} pct={top.pct} />
            </Pressable>
            <View style={styles.row2}>
              <View style={styles.pct}>
                <Label color={colors.blueSub}>Already yours</Label>
                <Text style={styles.big} accessibilityLabel={`${top.pct} percent`}>
                  {top.pct}%
                </Text>
                <Label color={colors.blueSub}>
                  {formatMoney(top.gotCents)} of {formatMoney(top.priceCents, { whole: true })}
                </Label>
              </View>
              <View style={styles.stack}>
                <Tile style={{ flex: 1 }}>
                  <Label>Today</Label>
                  <Text style={ui.num}>+{formatMoney(today)}</Text>
                </Tile>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Show work hours still to go"
                  onPress={() => setShowHours((v) => !v)}
                  style={[ui.tile, { flex: 1 }]}
                >
                  <Label>Still to go</Label>
                  <Text style={styles.hours}>
                    {showHours ? `${hoursLeft(top.priceCents - top.gotCents, state.settings) ?? '?'} hrs of work` : 'Tap to see'}
                  </Text>
                </Pressable>
              </View>
            </View>
            <Tile style={top.pct >= 100 ? { backgroundColor: colors.done } : undefined}>
              <Text style={styles.msg}>{progressLine(top.pct, top.name, state.lastSpendLabel)}</Text>
              {top.pct >= 100 && (
                <View style={styles.doneActions}>
                  <Button title="I bought it" onPress={bought} style={{ flex: 2 }} />
                  <ShareCardButton item={top} settings={state.settings} style={{ flex: 1 }} />
                </View>
              )}
            </Tile>
          </View>
        ) : (
          <View style={styles.empty}>
            <Text accessibilityRole="header" style={styles.msg}>
              Nothing on your list yet.
            </Text>
            <Label>What would you buy with your next paycheck?</Label>
            <Button title="Add something you want" onPress={() => router.push('/add-item')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
          </View>
        )}

        <NotifyOffer onShift={!!state.activeShift} hasItem={!!top && top.pct < 100} />

        <View style={styles.actions}>
          <Button title={state.activeShift ? 'End shift' : 'Start shift'} onPress={toggleShift} style={{ flex: 2 }} />
          <Button title="Log spend" kind="secondary" onPress={() => router.push('/log-spend')} style={{ flex: 1 }} />
        </View>
        <View style={styles.actions2}>
          <Button title="I skipped it" kind="secondary" onPress={() => router.push('/log-skip')} style={{ flex: 1, minHeight: 50 }} />
          {!state.activeShift && (
            <Button title="Add past shift" kind="secondary" onPress={() => router.push('/log-shift')} style={{ flex: 1, minHeight: 50 }} />
          )}
        </View>

        <View style={styles.hd}>
          <Text accessibilityRole="header" style={styles.h2}>
            Your list
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Add item" onPress={() => router.push('/add-item')} style={styles.link}>
            <Text style={styles.linkText}>+ Add item</Text>
          </Pressable>
        </View>

        <View style={{ gap: 8 }}>
          {alloc.map((it, i) => (
            <View key={it.id} style={styles.qrow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${it.name}`}
                onPress={() => router.push({ pathname: '/item', params: { id: it.id } })}
                style={({ pressed }) => [styles.qmain, pressed && { opacity: 0.7 }]}
              >
                {it.imageUri ? (
                  <Image source={{ uri: it.imageUri }} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: colors.soft }]} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.qname} numberOfLines={1}>
                    {it.name}
                  </Text>
                  <Label>
                    {it.pct}% · {formatMoney(it.priceCents, { whole: true })}
                  </Label>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${it.name} up`}
                disabled={i === 0}
                onPress={() => dispatch({ type: 'moveItem', id: it.id, delta: -1 })}
                style={[styles.mini, i === 0 && { opacity: 0.35 }]}
              >
                <Text style={styles.miniText}>↑</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${it.name} down`}
                disabled={i === alloc.length - 1}
                onPress={() => dispatch({ type: 'moveItem', id: it.id, delta: 1 })}
                style={[styles.mini, i === alloc.length - 1 && { opacity: 0.35 }]}
              >
                <Text style={styles.miniText}>↓</Text>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      {toast && (
        <View style={[styles.toast, { bottom: insets.bottom + 24 }]} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  h1: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.8, color: colors.ink },
  icon: { width: 44, height: 44, borderRadius: 999, backgroundColor: colors.tile, alignItems: 'center', justifyContent: 'center' },
  live: {
    backgroundColor: colors.blue,
    borderRadius: radius.tile,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grid: { gap: 12 },
  row2: { flexDirection: 'row', gap: 12 },
  pct: {
    flex: 1,
    backgroundColor: colors.blue,
    borderRadius: radius.photo,
    padding: 16,
    minHeight: 150,
    justifyContent: 'space-between',
  },
  big: { fontFamily: fonts.extrabold, fontSize: 54, letterSpacing: -2.5, color: '#fff', lineHeight: 58 },
  stack: { flex: 1, gap: 12 },
  hours: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.ink },
  msg: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.ink },
  empty: {
    height: 300,
    borderRadius: radius.photo,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 6,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  actions2: { flexDirection: 'row', gap: 10 },
  doneActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  hd: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, paddingHorizontal: 4 },
  h2: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  linkText: { fontFamily: fonts.bold, fontSize: 16, color: colors.blue },
  qrow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.tile, borderRadius: 18, padding: 8 },
  qmain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  thumb: { width: 48, height: 48, borderRadius: 12 },
  qname: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  mini: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  miniText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    backgroundColor: colors.navy,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  toastText: { fontFamily: fonts.semibold, color: '#fff', fontSize: 15 },
});
