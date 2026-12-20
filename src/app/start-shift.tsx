import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Sheet } from '../components/Sheet';
import { ShiftLengthFields } from '../components/ShiftLengthFields';
import { Field, Segmented, ui } from '../components/ui';
import { formatMoney, parseDollars, wantsPerHourCents } from '../lib/money';
import { parseShiftLength, splitMinutes } from '../lib/shiftLength';
import { DEFAULT_SHIFT_MINUTES, QUICK_SHIFT_HOURS } from '../lib/startShift';
import { useAppStore } from '../store/AppStore';

/** Before the timer runs: confirm today's pay and how long the shift is, so it can stop by itself. */
export default function StartShift() {
  const { state, dispatch } = useAppStore();
  const { settings } = state;
  const [rate, setRate] = useState((settings.hourlyCents / 100).toString());
  const first = splitMinutes(settings.shiftMinutes ?? DEFAULT_SHIFT_MINUTES);
  const [hours, setHours] = useState(first.hours);
  const [mins, setMins] = useState(first.mins);
  const [error, setError] = useState<string | null>(null);

  if (state.activeShift) {
    return (
      <Sheet title="Your shift is already running" submitTitle="OK" onSubmit={() => router.back()}>
        <Text style={ui.label}>Tap End shift on the home screen when you are done.</Text>
      </Sheet>
    );
  }

  const hourlyCents = parseDollars(rate);
  const quick = mins.trim() === '' || mins.trim() === '0' ? Number(hours) : NaN;
  const toWants = hourlyCents ? formatMoney(Math.floor(wantsPerHourCents({ hourlyCents, sharePct: settings.sharePct }))) : null;

  function start() {
    if (!hourlyCents) return setError('Add your hourly pay, like 18.50.');
    const r = parseShiftLength(hours, mins);
    if ('error' in r) return setError(r.error);
    dispatch({ type: 'startShift', now: Date.now(), hourlyCents, minutes: r.minutes });
    router.back();
  }

  return (
    <Sheet title="Starting your shift" submitTitle="Start shift" onSubmit={start} error={error}>
      <Field
        label="Hourly pay today ($)"
        keyboardType="decimal-pad"
        value={rate}
        onChangeText={(v) => {
          setRate(v);
          setError(null);
        }}
        selectTextOnFocus
      />
      {toWants ? <Text style={[ui.label, { marginTop: -4 }]}>{`${toWants} of every hour goes to your list.`}</Text> : null}

      <Text style={[ui.label, { marginTop: 10, fontSize: 15 }]}>How long is today&apos;s shift?</Text>
      <Segmented
        options={QUICK_SHIFT_HOURS}
        value={quick}
        onChange={(h) => {
          setHours(String(h));
          setMins('0');
          setError(null);
        }}
        format={(h) => `${h}h`}
      />
      <View style={{ marginTop: 4 }}>
        <ShiftLengthFields hours={hours} mins={mins} setHours={setHours} setMins={setMins} />
      </View>
      <Text style={[ui.label, { fontSize: 14 }]}>The timer stops by itself when it is up. You can end it sooner any time.</Text>
    </Sheet>
  );
}
