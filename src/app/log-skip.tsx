import { router } from 'expo-router';

import { MoneyForm } from '../components/MoneyForm';
import { skipToast } from '../lib/copy';
import { allocate, formatMoney } from '../lib/money';
import { newId, useAppStore } from '../store/AppStore';
import { showToast } from '../store/toast';

/** The price of something the user chose not to buy goes to their list. */
export default function LogSkip() {
  const { state, dispatch } = useAppStore();
  return (
    <MoneyForm
      title="I saved money"
      symbol="save"
      submitTitle="Save it"
      onSave={(label, amountCents) => {
        dispatch({ type: 'logSkip', id: newId(), label, amountCents, now: Date.now() });
        const top = allocate(state.poolCents + amountCents, state.items)[0];
        showToast(skipToast(formatMoney(amountCents), top?.name, top?.pct));
        router.back();
      }}
    />
  );
}
