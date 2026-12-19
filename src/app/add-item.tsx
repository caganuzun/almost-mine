import { router } from 'expo-router';
import { useState } from 'react';

import { ItemForm } from '../components/ItemForm';
import { Sheet } from '../components/Sheet';
import { validateItemDraft, type ItemDraft } from '../lib/item';
import { newId, useAppStore } from '../store/AppStore';

export default function AddItem() {
  const { dispatch } = useAppStore();
  const [draft, setDraft] = useState<ItemDraft>({ name: '', price: '', link: '' });
  const [error, setError] = useState<string | null>(null);

  function save() {
    const v = validateItemDraft(draft);
    if (!v.ok) return setError(v.error);
    dispatch({ type: 'addItem', item: { id: newId(), ...v.fields, createdAt: Date.now() } });
    router.back();
  }

  return (
    <Sheet title="Add something you want" submitTitle="Add to list" onSubmit={save} error={error}>
      <ItemForm draft={draft} onChange={setDraft} />
    </Sheet>
  );
}
