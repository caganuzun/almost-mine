import { router } from 'expo-router';
import { useState } from 'react';

import { ItemForm } from '../components/ItemForm';
import { Sheet } from '../components/Sheet';
import { validateItemDraft, type ItemDraft } from '../lib/item';
import { newId, useAppStore } from '../store/AppStore';

export default function AddItem() {
  const { state, dispatch } = useAppStore();
  const [draft, setDraft] = useState<ItemDraft>({ name: '', price: '', link: '' });
  const [error, setError] = useState<string | null>(null);

  function save() {
    const v = validateItemDraft(draft);
    if (!v.ok) return setError(v.error);
    dispatch({ type: 'addItem', item: { id: newId(), ...v.fields, createdAt: Date.now() }, haveCents: v.haveCents });
    router.back();
  }

  return (
    <Sheet title="What do you want?" symbol="gift" submitTitle="I want this" onSubmit={save}>
      <ItemForm
        askHave={state.items.length === 0}
        draft={draft}
        error={error}
        onChange={(d) => {
          setDraft(d);
          setError(null);
        }}
      />
    </Sheet>
  );
}
