import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Sheet } from '../components/Sheet';
import { readTips } from '../components/TipsField';
import { Field, useUi } from '../components/ui';
import { tipsToast } from '../lib/copy';
import { formatMoney, tipsToWants } from '../lib/money';
import { useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';

/** Tips for a shift that is already saved, like one that stopped by itself. */
export default function AddTips() {
  const ui = useUi();
  const { state, dispatch } = useAppStore();
  const p = useLocalSearchParams<{ index: string; at: string }>();
  const index = Number(p.index);
  const startedAt = Number(p.at);
  const shift = state.shifts[index]?.startedAt === startedAt ? state.shifts[index] : undefined;
  const [tips, setTips] = useState(shift?.tipsCents ? (shift.tipsCents / 100).toString() : '');
  const [error, setError] = useState<string | null>(null);

  if (!shift) {
    return (
      <Sheet title="That work is gone" symbol="work" submitTitle="OK" onSubmit={() => router.back()}>
        <Text style={ui.label}>It is not in your history anymore.</Text>
      </Sheet>
    );
  }

  function save() {
    const tipsCents = readTips(tips);
    if (tipsCents === null) return setError('Type your tips like 40 or 12.50.');
    dispatch({ type: 'setTips', index, startedAt, tipsCents, now: Date.now() });
    if (tipsCents > 0) showToast(tipsToast(formatMoney(tipsToWants(tipsCents, shift!.sharePct))));
    router.back();
  }

  return (
    <Sheet title="Any tips?" symbol="coin" submitTitle="Save" onSubmit={save} error={error}>
      <Field
        label="Tips ($)"
        accessibilityLabel="Tips in dollars"
        placeholder="40"
        keyboardType="decimal-pad"
        value={tips}
        onChangeText={(v) => {
          setTips(v);
          setError(null);
        }}
        autoFocus
        selectTextOnFocus
      />
    </Sheet>
  );
}
