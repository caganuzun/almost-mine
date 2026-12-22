import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Drawing } from '../components/Drawing';
import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { readTips, TipsField } from '../components/TipsField';
import { useUi } from '../components/ui';
import { longShiftNote, shiftEndToast } from '../lib/copy';
import { formatDuration } from '../lib/history';
import { formatMoney, shiftEarnedCents, tipsToWants } from '../lib/money';
import { parseShiftLength, splitMinutes } from '../lib/shiftLength';
import { useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';
import { themed, useColors } from '../store/Theme';
import { fonts } from '../theme';

/** Save the running shift. The length can be fixed first, or the timer dropped if it was a mistake. */
export default function EndShift() {
  const colors = useColors();
  const styles = useStyles();
  const ui = useUi();
  const { state, dispatch } = useAppStore();
  const [now] = useState(() => Date.now());
  const shift = state.activeShift;
  const until = shift?.endsAt ? Math.min(now, shift.endsAt) : now;
  const timed = shift ? Math.max(1, Math.round((until - shift.startedAt) / 60_000)) : 1;
  const start = splitMinutes(timed);
  const [hours, setHours] = useState(start.hours);
  const [mins, setMins] = useState(start.mins);
  const [tips, setTips] = useState('');
  const [fixing, setFixing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!shift) {
    return (
      <Sheet title="You are not clocked in" symbol="work" submitTitle="OK" onSubmit={() => router.back()}>
        <Text style={ui.label}>Tap Clock in on the home screen.</Text>
      </Sheet>
    );
  }

  function save() {
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    const tipsCents = readTips(tips);
    if (tipsCents === null) return setError('Type your tips like 40 or 12.50.');
    const at = Date.now();
    // Keep the timer's exact seconds unless the user changed the numbers.
    const changed = r.minutes !== timed;
    const fromPay = shiftEarnedCents(changed ? { ...shift!, startedAt: at - r.minutes * 60_000, endsAt: undefined } : shift!, at);
    const earned = fromPay + tipsToWants(tipsCents, shift!.sharePct);
    dispatch({ type: 'endShift', now: at, minutes: changed ? r.minutes : undefined, tipsCents });
    showToast(shiftEndToast(formatMoney(earned)));
    router.back();
  }

  function discard() {
    dispatch({ type: 'discardShift' });
    router.back();
  }

  const note = longShiftNote(timed);
  const typed = parseShiftLength(hours, mins);
  const fromPay =
    'minutes' in typed && typed.minutes !== timed
      ? shiftEarnedCents({ ...shift, startedAt: 0, endsAt: undefined }, typed.minutes * 60_000)
      : shiftEarnedCents(shift, now);
  const earned = fromPay + tipsToWants(readTips(tips) ?? 0, shift.sharePct);
  return (
    <Sheet
      title="All done?"
      symbol="work"
      submitTitle="Clock out"
      onSubmit={save}
      error={error}
      footer={
        <Pressable accessibilityRole="button" onPress={discard} style={styles.link}>
          <Text style={[styles.linkText, { color: colors.sub }]}>I didn&apos;t work. Delete it</Text>
        </Pressable>
      }
    >
      <View style={styles.earned} accessible>
        <Drawing name="coin" size={64} />
        <Text style={styles.big}>+{formatMoney(earned)}</Text>
      </View>
      <TipsField value={tips} onChange={(v) => { setTips(v); setError(null); }} startOpen={!!state.shifts.at(-1)?.tipsCents} />
      {note ? <Text style={[ui.label, { fontSize: 16, textAlign: 'center' }]}>{note}</Text> : null}
      {fixing || note ? (
        <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} />
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setFixing(true)} style={styles.link}>
          <Text style={styles.linkText}>
            {formatDuration(timed * 60_000)} · <Text style={{ color: colors.blue }}>Fix the time</Text>
          </Text>
        </Pressable>
      )}
    </Sheet>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  earned: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 24 },
  big: { fontFamily: fonts.display, fontSize: 39, color: colors.ink },
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
}));
