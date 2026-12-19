import { router } from 'expo-router';
import { useState } from 'react';

import { Sheet } from '../components/Sheet';
import { Field } from '../components/ui';
import { parseDollars } from '../lib/money';
import { newId, useAppStore } from '../store/AppStore';

export default function LogSpend() {
  const { dispatch } = useAppStore();
  const [where, setWhere] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  function save() {
    const cents = parseDollars(amount);
    if (!cents) return setError('Add an amount, like 12 or 4.50.');
    dispatch({ type: 'logSpend', id: newId(), label: where, amountCents: cents, now: Date.now() });
    router.back();
  }

  return (
    <Sheet title="Log a spend" submitTitle="Save" onSubmit={save} error={error}>
      <Field label="Where did it go?" placeholder="Pizza" value={where} onChangeText={setWhere} autoFocus />
      <Field label="How much ($)" placeholder="12" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
    </Sheet>
  );
}
