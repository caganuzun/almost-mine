import { router } from 'expo-router';

import { MoneyForm } from '../components/MoneyForm';
import { newId, useAppStore } from '../store/AppStore';

export default function LogSpend() {
  const { dispatch } = useAppStore();
  return (
    <MoneyForm
      title="I spent money"
      symbol="spend"
      submitTitle="Done"
      onSave={(label, amountCents) => {
        dispatch({ type: 'logSpend', id: newId(), label, amountCents, now: Date.now() });
        router.back();
      }}
    />
  );
}
