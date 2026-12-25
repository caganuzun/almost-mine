import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing } from '../components/Drawing';
import { TAB_BAR_SPACE, TabBar } from '../components/TabBar';
import { Button, Label, PlusPill, Tile } from '../components/ui';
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
import { symbolForLabel, type SymbolName } from '../lib/symbols';
import { useAppStore, useTicker } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Shifts, spends and things bought, grouped by day, with this month on top. */
export default function History() {
  const colors = useColors();
  const styles = useStyles();
  const { state, dispatch } = useAppStore();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const now = useTicker(!!state.activeShift);

  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const entries = useMemo(() => historyEntries(state, { now, earnedCents: live }), [state, now, live]);
  const days = useMemo(() => groupByDay(entries), [entries]);
  const month = useMemo(() => monthTotals(entries, now), [entries, now]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}>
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

        {/* For a shift the timer missed. */}
        <Button
          title="Add work I did before"
          kind="secondary"
          onPress={() => router.push('/log-shift')}
          style={{ backgroundColor: colors.tile }}
        />

        {days.length === 0 ? (
          <Tile>
            <Text style={styles.title}>Nothing here yet.</Text>
            <Label>Your work shows up here.</Label>
          </Tile>
        ) : (
          days.map((d) => (
            <View key={d.dayStart} style={{ gap: 8 }}>
              <Text style={styles.day}>{dayLabel(d.dayStart, now)}</Text>
              <View style={styles.card}>
                {d.entries.map((e, i) => (
                  <Row
                    key={e.key}
                    entry={e}
                    now={now}
                    first={i === 0}
                    open={openKey === e.key}
                    onPress={() => setOpenKey(openKey === e.key ? null : e.key)}
                    onDelete={() => {
                      if (e.removal) dispatch({ ...e.removal, now: Date.now() });
                      setOpenKey(null);
                    }}
                  />
                ))}
              </View>
            </View>
          ))
        )}
        {entries.some((e) => e.removal) ? <Text style={styles.hint}>Made a mistake? Tap it, then tap Delete.</Text> : null}
      </ScrollView>
      <TabBar />
    </View>
  );
}

type RowProps = { entry: HistoryEntry; now: number; first: boolean; open: boolean; onPress: () => void; onDelete: () => void };

/** Tap a row to show its Delete button. */
function Row({ entry: e, now, first, open, onPress, onDelete }: RowProps) {
  const styles = useStyles();
  let symbol: SymbolName;
  let title: string;
  let detail: string;
  let amount: string;
  let positive = false;

  if (e.kind === 'shift') {
    symbol = 'work';
    title = e.endedAt === null ? 'Working now' : 'Work';
    detail = shiftDetail(e, now);
    amount = `+${formatMoney(e.earnedCents)}`;
    positive = true;
  } else if (e.kind === 'spend') {
    symbol = symbolForLabel(e.label, 'spend');
    title = e.label;
    detail = formatClock(e.at);
    amount = formatMoney(e.amountCents);
  } else if (e.kind === 'skip') {
    symbol = 'save';
    title = e.had ? e.label : `Saved: ${e.label}`;
    detail = formatClock(e.at);
    amount = `+${formatMoney(e.amountCents)}`;
    positive = true;
  } else {
    symbol = 'gift';
    title = e.name;
    detail = `Now yours · ${formatClock(e.at)}`;
    amount = formatMoney(e.priceCents, { whole: true });
  }

  return (
    <View style={!first && styles.rowLine}>
      <Pressable
        disabled={!e.removal}
        onPress={onPress}
        style={styles.row}
        accessible
        accessibilityRole={e.removal ? 'button' : 'text'}
        accessibilityLabel={`${title}, ${detail}, ${amount}`}
      >
        <Drawing name={symbol} size={42} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Label>{detail}</Label>
        </View>
        {positive ? <PlusPill>{amount}</PlusPill> : <Text style={styles.amount}>{amount}</Text>}
      </Pressable>
      {open && e.removal?.type === 'removeShift' ? (
        <Button
          title={e.kind === 'shift' && e.tipsCents ? `Tips: ${formatMoney(e.tipsCents)}` : 'Add tips'}
          kind="secondary"
          onPress={() => {
            const r = e.removal;
            if (r?.type === 'removeShift') router.push({ pathname: '/add-tips', params: { index: r.index, at: r.startedAt } });
          }}
          style={styles.rowButton}
        />
      ) : null}
      {open ? (
        <Button title="Delete" accessibilityLabel={`Delete ${title}`} kind="secondary" onPress={onDelete} style={styles.rowButton} />
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    gap: 14,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  h1: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: colors.ink,
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  month: {
    backgroundColor: colors.navy,
    borderRadius: radius.photo,
    padding: 22,
    gap: 12,
  },
  monthRow: { flexDirection: 'row', gap: 12 },
  monthNum: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: '#FFFFFF',
  },
  monthLine: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: '#FFFFFF',
  },
  day: {
    fontFamily: fonts.bold,
    fontSize: 20,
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
  /** Rows sit on a card, so their buttons need a shade of their own in both themes. */
  rowButton: { backgroundColor: colors.soft, marginBottom: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.sub, textAlign: 'center' },
  amount: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
}));
