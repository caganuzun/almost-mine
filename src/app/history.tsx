import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Label, Tile, ui } from '../components/ui';
import {
  dayLabel,
  formatClock,
  formatDuration,
  groupByDay,
  historyEntries,
  monthLine,
  monthName,
  monthTotals,
  shiftDetail,
  type HistoryEntry,
} from '../lib/history';
import { formatMoney, shiftEarnedCents } from '../lib/money';
import { useAppStore, useTicker } from '../store/AppStore';
import { colors, fonts, radius } from '../theme';

/** Shifts, spends and things bought, grouped by day, with this month on top. */
export default function History() {
  const { state } = useAppStore();
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const entries = useMemo(() => historyEntries(state, { now, earnedCents: live }), [state, now, live]);
  const days = useMemo(() => groupByDay(entries), [entries]);
  const month = useMemo(() => monthTotals(entries, now), [entries, now]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.icon}>
            <Text style={styles.iconText}>‹</Text>
          </Pressable>
          <Text style={styles.h1}>History</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.month}>
          <Label color={colors.blueSub}>{monthName(now)} so far</Label>
          <View style={styles.monthRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.monthNum}>{formatDuration(month.workedMs)}</Text>
              <Label color={colors.blueSub}>worked</Label>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.monthNum}>+{formatMoney(month.earnedCents)}</Text>
              <Label color={colors.blueSub}>to your list</Label>
            </View>
          </View>
          <Text style={styles.monthLine}>{monthLine(month)}</Text>
        </View>

        {days.length === 0 ? (
          <Tile>
            <Text style={styles.title}>Nothing here yet.</Text>
            <Label>Start a shift and it will show up here.</Label>
          </Tile>
        ) : (
          days.map((d) => (
            <View key={d.dayStart} style={{ gap: 8 }}>
              <Text style={styles.day}>{dayLabel(d.dayStart, now)}</Text>
              <View style={styles.card}>
                {d.entries.map((e, i) => (
                  <Row key={e.key} entry={e} now={now} first={i === 0} />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function Row({ entry: e, now, first }: { entry: HistoryEntry; now: number; first: boolean }) {
  let dot: string;
  let title: string;
  let detail: string;
  let amount: string;
  let amountColor: string = colors.ink;

  if (e.kind === 'shift') {
    dot = e.endedAt === null ? colors.live : colors.blue;
    title = e.endedAt === null ? 'On shift now' : 'Shift';
    detail = shiftDetail(e, now);
    amount = `+${formatMoney(e.earnedCents)}`;
    amountColor = colors.blue;
  } else if (e.kind === 'spend') {
    dot = colors.sub;
    title = e.label;
    detail = formatClock(e.at);
    amount = formatMoney(e.amountCents);
    amountColor = colors.sub;
  } else if (e.kind === 'skip') {
    dot = colors.blue;
    title = `Skipped: ${e.label}`;
    detail = formatClock(e.at);
    amount = `+${formatMoney(e.amountCents)}`;
    amountColor = colors.blue;
  } else {
    dot = colors.done;
    title = e.name;
    detail = `Now yours · ${formatClock(e.at)}`;
    amount = formatMoney(e.priceCents, { whole: true });
  }

  return (
    <View style={[styles.row, !first && styles.rowLine]} accessible accessibilityLabel={`${title}, ${detail}, ${amount}`}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Label>{detail}</Label>
      </View>
      <Text style={[ui.num, styles.amount, { color: amountColor }]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    gap: 12,
    maxWidth: 430,
    width: '100%',
    alignSelf: 'center',
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.ink,
    marginTop: -2,
  },
  month: {
    backgroundColor: colors.blue,
    borderRadius: radius.photo,
    padding: 16,
    gap: 10,
  },
  monthRow: { flexDirection: 'row', gap: 12 },
  monthNum: {
    fontFamily: fonts.extrabold,
    fontSize: 28,
    letterSpacing: -1,
    color: '#fff',
  },
  monthLine: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: '#fff',
  },
  day: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.sub,
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  card: {
    backgroundColor: colors.tile,
    borderRadius: radius.tile,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    minHeight: 56,
  },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  amount: { fontSize: 16, letterSpacing: -0.2 },
});
