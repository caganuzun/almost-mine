import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { ShareCoins } from '../components/ShareCoins';
import { Sheet } from '../components/Sheet';
import { Field, useUi } from '../components/ui';
import { checkPay } from '../lib/onboarding';
import { useAppStore } from '../store/AppStore';

export default function Pay() {
  const ui = useUi();
  const { state, dispatch } = useAppStore();
  const [rate, setRate] = useState((state.settings.hourlyCents / 100).toString());
  const [sharePct, setSharePct] = useState(state.settings.sharePct);
  const [error, setError] = useState<string | null>(null);

  function save() {
    const pay = checkPay(rate);
    if (!pay.ok) return setError(pay.error);
    dispatch({ type: 'updateSettings', settings: { hourlyCents: pay.value, sharePct }, now: Date.now() });
    router.back();
  }

  return (
    <Sheet title="Your pay" symbol="coin" submitTitle="Save" onSubmit={save} error={error}>
      <Field label="One hour of work ($)" keyboardType="decimal-pad" value={rate} onChangeText={setRate} />
      <Text style={ui.label}>After taxes, if you know it.</Text>
      <Text style={[ui.label, { fontSize: 16, marginTop: 10 }]}>How much goes to your list?</Text>
      <ShareCoins pct={sharePct} onChange={setSharePct} />
    </Sheet>
  );
}
