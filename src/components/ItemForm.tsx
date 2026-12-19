import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { ItemDraft } from '../lib/item';
import { savePhoto } from '../lib/photoStore';
import { newId } from '../store/AppStore';
import { colors, fonts, radius } from '../theme';
import { Field, ui } from './ui';

type Props = { draft: ItemDraft; onChange: (d: ItemDraft) => void };

/** Photo, name, price and link fields. Shared by the add and edit screens. */
export function ItemForm({ draft, onChange }: Props) {
  const set = (patch: Partial<ItemDraft>) => onChange({ ...draft, ...patch });

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (res.canceled || !res.assets[0]) return;
    // Keep our own copy (new name each time) so it survives the picker's cache being cleared.
    // Replaced or removed photos are deleted by the store; unsaved picks are swept on next launch.
    set({ imageUri: await savePhoto(res.assets[0].uri, newId()) });
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={draft.imageUri ? 'Change photo' : 'Choose a photo'}
        onPress={pickPhoto}
        style={styles.photo}
      >
        {draft.imageUri ? (
          <>
            <Image source={{ uri: draft.imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Text style={styles.badge}>Change photo</Text>
          </>
        ) : (
          <Text style={styles.photoText}>+ Add a photo</Text>
        )}
      </Pressable>
      <Field label="Name" placeholder="Denim jacket" value={draft.name} onChangeText={(name) => set({ name })} />
      <Field
        label="Price ($)"
        placeholder="80"
        keyboardType="decimal-pad"
        value={draft.price}
        onChangeText={(price) => set({ price })}
      />
      <Field
        label="Link (optional)"
        placeholder="https://"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        value={draft.link}
        onChangeText={(link) => set({ link })}
      />
      <Text style={ui.label}>Photos stay on your phone.</Text>
    </>
  );
}

const styles = StyleSheet.create({
  photo: {
    height: 180,
    borderRadius: radius.photo,
    backgroundColor: colors.tile,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.line,
    borderStyle: 'dashed',
  },
  photoText: { fontFamily: fonts.bold, color: colors.blue, fontSize: 16 },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(11,20,48,0.75)',
    color: '#fff',
    fontFamily: fonts.bold,
    fontSize: 13,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
