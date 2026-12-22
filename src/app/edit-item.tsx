import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ItemForm } from '../components/ItemForm';
import { Sheet } from '../components/Sheet';
import { Button, useUi } from '../components/ui';
import { draftFromItem, normalizeLink, validateItemDraft, type ItemDraft } from '../lib/item';
import { useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

export default function EditItem() {
  const colors = useColors();
  const styles = useStyles();
  const ui = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppStore();
  const item = state.items.find((i) => i.id === id);
  const [draft, setDraft] = useState<ItemDraft | null>(() => (item ? draftFromItem(item) : null));
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (!item || !draft) {
    return (
      <View style={styles.gone}>
        <Text style={styles.goneText}>{"This item isn't on your list anymore."}</Text>
        <Button title="Back to list" onPress={() => router.back()} />
      </View>
    );
  }

  function save() {
    const v = validateItemDraft(draft!);
    if (!v.ok) return setError(v.error);
    // A backed-up photo may have arrived while this form was open.
    const imageUri = v.fields.imageUri ?? item!.imageUri;
    dispatch({ type: 'updateItem', id: item!.id, changes: { ...v.fields, imageUri } });
    router.back();
  }

  function openLink() {
    const url = normalizeLink(draft!.link);
    if (!url) return setError("That link doesn't look right. Try something like nike.com/shoe.");
    Linking.openURL(url).catch(() => setError("Couldn't open that link."));
  }

  function remove() {
    dispatch({ type: 'removeItem', id: item!.id });
    router.back();
  }

  const footer = (
    <View style={styles.footer}>
      {draft.link.trim() ? (
        <Button title="Open link" kind="secondary" onPress={openLink} accessibilityLabel={`Open link for ${item.name}`} />
      ) : null}
      {confirmRemove ? (
        <View style={styles.confirm}>
          <Text style={ui.label}>Take {item.name} off your list? The money you saved stays and moves to the next thing.</Text>
          <View style={styles.row}>
            <Button title="Yes, remove" onPress={remove} style={{ flex: 1, backgroundColor: colors.sub }} />
            <Button title="Keep it" kind="secondary" onPress={() => setConfirmRemove(false)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <Button title="Remove from list" kind="secondary" onPress={() => setConfirmRemove(true)} />
      )}
    </View>
  );

  return (
    <Sheet title="Edit" submitTitle="Save" onSubmit={save} footer={footer}>
      <ItemForm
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

const useStyles = themed((colors) => StyleSheet.create({
  footer: { gap: 10, marginTop: 8 },
  confirm: { gap: 10, backgroundColor: colors.tile, borderRadius: radius.button, padding: 14 },
  row: { flexDirection: 'row', gap: 10 },
  gone: { flex: 1, padding: 24, gap: 16, justifyContent: 'center', backgroundColor: colors.bg },
  goneText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink, textAlign: 'center' },
}));
