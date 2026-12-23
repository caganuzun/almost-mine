import { router } from 'expo-router';
import { useState } from 'react';

import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { readTips, TipsField } from '../components/TipsField';
import { pastShiftToast } from '../lib/copy';
import { formatMoney, shiftEarnedCents, tipsToWants } from '../lib/money';
import { parseShiftLength } from '../lib/shiftLength';
import { useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';

/** Add a shift that already happened, for when the timer wasn't running. */
export default function LogShift() {
  const { state, dispatch } = useAppStore();
  const [hours, setHours] = useState('4');
  const [mins, setMins] = useState('0');
  const [tips, setTips] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { hourlyCents, sharePct } = state.settings;

  function save() {
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    const tipsCents = readTips(tips);
    if (tipsCents === null) return setError('Type your tips like 40 or 12.50.');
    const now = Date.now();
    const fromPay = shiftEarnedCents({ startedAt: now - r.minutes * 60_000, hourlyCents, sharePct }, now);
    const earned = fromPay + tipsToWants(tipsCents, sharePct);
    dispatch({ type: 'logPastShift', minutes: r.minutes, now, tipsCents });
    showToast(pastShiftToast(formatMoney(earned)));
    router.back();
  }

  return (
    <Sheet title="How long did you work?" symbol="work" submitTitle="Add it" onSubmit={save} error={error}>
      <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} />
      <TipsField value={tips} onChange={(v) => { setTips(v); setError(null); }} startOpen={!!state.shifts.at(-1)?.tipsCents} />
    </Sheet>
  );
}
