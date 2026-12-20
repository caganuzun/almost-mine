import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { ui } from '../components/ui';
import { longShiftNote, shiftEndToast } from '../lib/copy';
import { formatMoney, shiftEarnedCents } from '../lib/money';
import { parseShiftLength, splitMinutes } from '../lib/shiftLength';
import { useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';
import { colors, fonts } from '../theme';

/** Save the running shift. The length can be fixed first, or the timer dropped if it was a mistake. */
export default function EndShift() {
  const { state, dispatch } = useAppStore();
  const [now] = useState(() => Date.now());
  const shift = state.activeShift;
  const until = shift?.endsAt ? Math.min(now, shift.endsAt) : now;
  const timed = shift ? Math.max(1, Math.round((until - shift.startedAt) / 60_000)) : 1;
  const start = splitMinutes(timed);
  const [hours, setHours] = useState(start.hours);
  const [mins, setMins] = useState(start.mins);
  const [error, setError] = useState<string | null>(null);

  if (!shift) {
    return (
      <Sheet title="No shift running" submitTitle="OK" onSubmit={() => router.back()}>
        <Text style={ui.label}>Start a shift from the home screen.</Text>
      </Sheet>
    );
  }

  function save() {
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    const at = Date.now();
    // Keep the timer's exact seconds unless the user changed the numbers.
    const changed = r.minutes !== timed;
    const earned = shiftEarnedCents(changed ? { ...shift!, startedAt: at - r.minutes * 60_000, endsAt: undefined } : shift!, at);
    dispatch({ type: 'endShift', now: at, minutes: changed ? r.minutes : undefined });
    showToast(shiftEndToast(formatMoney(earned)));
    router.back();
  }

  function discard() {
    dispatch({ type: 'discardShift' });
    router.back();
  }

  const note = longShiftNote(timed) ?? 'You can fix the time if it is off.';
  return (
    <Sheet
      title="Nice work. Save this shift?"
      submitTitle="Save shift"
      onSubmit={save}
      error={error}
      footer={
        <Pressable accessibilityRole="button" onPress={discard} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.sub }}>Didn&apos;t really work? Delete this timer</Text>
        </Pressable>
      }
    >
      <Text style={[ui.label, { fontSize: 15 }]}>{note}</Text>
      <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} />
    </Sheet>
  );
}
