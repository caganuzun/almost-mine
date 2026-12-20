import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { ui } from '../components/ui';
import { pastShiftToast } from '../lib/copy';
import { formatMoney, shiftEarnedCents } from '../lib/money';
import { parseShiftLength } from '../lib/shiftLength';
import { useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';

/** Add a shift that already happened, for when the timer wasn't running. */
export default function LogShift() {
  const { state, dispatch } = useAppStore();
  const [hours, setHours] = useState('4');
  const [mins, setMins] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const { hourlyCents, sharePct } = state.settings;

  function save() {
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    const now = Date.now();
    const earned = shiftEarnedCents({ startedAt: now - r.minutes * 60_000, hourlyCents, sharePct }, now);
    dispatch({ type: 'logPastShift', minutes: r.minutes, now });
    showToast(pastShiftToast(formatMoney(earned)));
    router.back();
  }

  return (
    <Sheet title="Add a past shift" submitTitle="Add shift" onSubmit={save} error={error}>
      <Text style={[ui.label, { fontSize: 15 }]}>
        At {formatMoney(hourlyCents, { whole: true })}/hr, {sharePct}% goes to your list.
      </Text>
      <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} />
    </Sheet>
  );
}
