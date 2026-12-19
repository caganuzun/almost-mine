import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { NotifySettingsRow } from '../components/Notifications';
import { Sheet } from '../components/Sheet';
import { Field } from '../components/ui';
import { parseDollars } from '../lib/money';
import { useAppStore } from '../store/AppStore';

export default function Settings() {
  const { state, dispatch } = useAppStore();
  const [rate, setRate] = useState((state.settings.hourlyCents / 100).toString());
  const [share, setShare] = useState(state.settings.sharePct.toString());
  const [error, setError] = useState<string | null>(null);

  function save() {
    const hourlyCents = parseDollars(rate);
    const sharePct = Math.round(Number(share));
    if (!hourlyCents) return setError('Add your hourly pay, like 18.50.');
    if (!(sharePct >= 1 && sharePct <= 100)) return setError('Pick a share between 1 and 100.');
    dispatch({ type: 'updateSettings', settings: { hourlyCents, sharePct }, now: Date.now() });
    router.back();
  }

  return (
    <Sheet title="Your pay" submitTitle="Save" onSubmit={save} error={error}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Hourly pay ($)" keyboardType="decimal-pad" value={rate} onChangeText={setRate} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Share for wants (%)" keyboardType="number-pad" value={share} onChangeText={setShare} />
        </View>
      </View>
      <NotifySettingsRow />
    </Sheet>
  );
}
