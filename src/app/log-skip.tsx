import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Sheet } from '../components/Sheet';
import { Field, ui } from '../components/ui';
import { skipToast } from '../lib/copy';
import { allocate, formatMoney, parseDollars } from '../lib/money';
import { newId, useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';

/** "I skipped it": the price of something the user chose not to buy goes to their list. */
export default function LogSkip() {
  const { state, dispatch } = useAppStore();
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  function save() {
    const cents = parseDollars(amount);
    if (!cents) return setError('Add an amount, like 6 or 4.50.');
    dispatch({ type: 'logSkip', id: newId(), label: what, amountCents: cents, now: Date.now() });
    const top = allocate(state.poolCents + cents, state.items)[0];
    showToast(skipToast(formatMoney(cents), top?.name, top?.pct));
    router.back();
  }

  return (
    <Sheet title="I skipped it" submitTitle="Add to my list" onSubmit={save} error={error}>
      <Text style={[ui.label, { fontSize: 15 }]}>Didn&apos;t buy that coffee? Its price goes straight to your list.</Text>
      <Field label="What did you skip?" placeholder="Coffee" value={what} onChangeText={setWhat} autoFocus />
      <Field label="How much was it ($)" placeholder="6" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
    </Sheet>
  );
}
