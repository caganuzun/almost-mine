import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Drawing } from '../components/Drawing';
import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { Field, useUi } from '../components/ui';
import { allocate, formatMoney, parseDollars, wantsPerHourCents } from '../lib/money';
import { checkPay } from '../lib/onboarding';
import { parseShiftLength, splitMinutes } from '../lib/shiftLength';
import { DEFAULT_SHIFT_MINUTES, QUICK_SHIFT_HOURS } from '../lib/startShift';
import { useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Before the timer runs: tap how long the shift is, so it can stop by itself. Pay is one tap away. */
export default function StartShift() {
  const colors = useColors();
  const styles = useStyles();
  const ui = useUi();
  const { state, dispatch } = useAppStore();
  const { settings } = state;
  const [rate, setRate] = useState((settings.hourlyCents / 100).toString());
  const first = splitMinutes(settings.shiftMinutes ?? DEFAULT_SHIFT_MINUTES);
  const [hours, setHours] = useState(first.hours);
  const [mins, setMins] = useState(first.mins);
  const [custom, setCustom] = useState(first.mins !== '0' || !QUICK_SHIFT_HOURS.includes(Number(first.hours)));
  const [editPay, setEditPay] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.activeShift) {
    return (
      <Sheet title="You are clocked in" symbol="work" submitTitle="OK" onSubmit={() => router.back()}>
        <Text style={ui.label}>Tap Clock out on the home screen when you are done.</Text>
      </Sheet>
    );
  }

  const hourlyCents = parseDollars(rate);
  const length = parseShiftLength(hours, mins);
  const toList =
    hourlyCents && 'minutes' in length
      ? Math.floor((wantsPerHourCents({ hourlyCents, sharePct: settings.sharePct }) * length.minutes) / 60)
      : null;
  const next = allocate(state.poolCents, state.items).find((i) => i.pct < 100);

  function start() {
    const pay = checkPay(rate);
    if (!pay.ok) return setError(pay.error);
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    dispatch({ type: 'startShift', now: Date.now(), hourlyCents: pay.value, minutes: r.minutes });
    router.back();
  }

  return (
    <Sheet title="How long today?" symbol="work" submitTitle="Clock in" onSubmit={start} error={error}>
      <View style={styles.grid}>
        {QUICK_SHIFT_HOURS.map((h) => {
          const on = !custom && Number(hours) === h;
          return (
            <Pressable
              key={h}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${h} hours`}
              onPress={() => {
                setHours(String(h));
                setMins('0');
                setCustom(false);
                setError(null);
              }}
              style={[styles.cell, on && styles.on]}
            >
              <Text style={styles.num}>{h}</Text>
              <Text style={[styles.unit, on && styles.unitOn]}>hours</Text>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ selected: custom }}
          accessibilityLabel="Another length"
          onPress={() => setCustom(true)}
          style={[styles.cell, custom && styles.on]}
        >
          <Text style={styles.num}>…</Text>
          <Text style={[styles.unit, custom && styles.unitOn]}>other</Text>
        </Pressable>
      </View>
      {custom ? <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} /> : null}

      {toList !== null ? (
        <View style={styles.result} accessible>
          <Drawing name="save" size={52} />
          <Text style={styles.resultText} numberOfLines={2}>
            +{formatMoney(toList, { whole: true })} for {next?.name ?? 'your list'}
          </Text>
        </View>
      ) : null}

      {editPay ? (
        <Field
          label="One hour of work today ($)"
          keyboardType="decimal-pad"
          value={rate}
          onChangeText={(v) => {
            setRate(v);
            setError(null);
          }}
          selectTextOnFocus
          autoFocus
        />
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Change my pay" onPress={() => setEditPay(true)} style={styles.pay}>
          <Text style={styles.payText}>
            {formatMoney(settings.hourlyCents, { whole: true })} an hour · <Text style={{ color: colors.blue, fontFamily: fonts.bold }}>Change</Text>
          </Text>
        </Pressable>
      )}
    </Sheet>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 92,
    borderRadius: radius.button,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  on: { borderColor: colors.blue, backgroundColor: colors.mint },
  num: { fontFamily: fonts.display, fontSize: 27, lineHeight: 32, color: colors.ink },
  unit: { fontFamily: fonts.semibold, fontSize: 15, color: colors.sub },
  unitOn: { color: colors.ink },
  result: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 6 },
  resultText: { flexShrink: 1, fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  pay: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  payText: { fontFamily: fonts.medium, fontSize: 17, color: colors.sub },
}));
