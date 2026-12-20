import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FLOATING_BAR_SPACE, FloatingBar } from '../components/FloatingBar';
import { Icon, type IconName, Label, PlusPill, Tile } from '../components/ui';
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
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + FLOATING_BAR_SPACE }]}>
        <Text accessibilityRole="header" style={styles.h1}>
          History
        </Text>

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
      <FloatingBar />
    </View>
  );
}

function Row({ entry: e, now, first }: { entry: HistoryEntry; now: number; first: boolean }) {
  let icon: IconName;
  let circle: string = colors.teal;
  let title: string;
  let detail: string;
  let amount: string;
  let positive = false;

  if (e.kind === 'shift') {
    icon = e.endedAt === null ? 'play' : 'briefcase-outline';
    if (e.endedAt === null) circle = colors.blue;
    title = e.endedAt === null ? 'On shift now' : 'Shift';
    detail = shiftDetail(e, now);
    amount = `+${formatMoney(e.earnedCents)}`;
    positive = true;
  } else if (e.kind === 'spend') {
    icon = 'bag-handle-outline';
    circle = '#A39C91';
    title = e.label;
    detail = formatClock(e.at);
    amount = formatMoney(e.amountCents);
  } else if (e.kind === 'skip') {
    icon = 'hand-left-outline';
    title = `Skipped: ${e.label}`;
    detail = formatClock(e.at);
    amount = `+${formatMoney(e.amountCents)}`;
    positive = true;
  } else {
    icon = 'gift-outline';
    circle = colors.navy;
    title = e.name;
    detail = `Now yours · ${formatClock(e.at)}`;
    amount = formatMoney(e.priceCents, { whole: true });
  }

  return (
    <View style={[styles.row, !first && styles.rowLine]} accessible accessibilityLabel={`${title}, ${detail}, ${amount}`}>
      <View style={[styles.dot, { backgroundColor: circle }]}>
        <Icon name={icon} size={22} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Label>{detail}</Label>
      </View>
      {positive ? <PlusPill>{amount}</PlusPill> : <Text style={styles.amount}>{amount}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    gap: 14,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    letterSpacing: -1,
    color: colors.ink,
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  month: {
    backgroundColor: colors.blue,
    borderRadius: radius.photo,
    padding: 22,
    gap: 12,
  },
  monthRow: { flexDirection: 'row', gap: 12 },
  monthNum: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    letterSpacing: -1.2,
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
    fontSize: 20,
    letterSpacing: -0.4,
    color: colors.ink,
    paddingHorizontal: 4,
    paddingTop: 10,
  },
  card: {
    backgroundColor: colors.tile,
    borderRadius: radius.tile,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    minHeight: 68,
  },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  dot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  amount: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
});
