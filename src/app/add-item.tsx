import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Sheet } from '../components/Sheet';
import { Field, ui } from '../components/ui';
import { parseDollars } from '../lib/money';
import { savePhoto } from '../lib/photoStore';
import { newId, useAppStore } from '../store/AppStore';
import { colors, fonts, radius } from '../theme';

export default function AddItem() {
  const { dispatch } = useAppStore();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [link, setLink] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled && res.assets[0]) setImageUri(res.assets[0].uri);
  }

  async function save() {
    if (saving) return;
    const priceCents = parseDollars(price);
    if (!name.trim()) return setError('Give it a name.');
    if (!priceCents) return setError('Add a price, like 80.');
    setSaving(true);
    const id = newId();
    // Keep our own copy so the photo survives the picker's cache being cleared.
    const storedUri = imageUri ? await savePhoto(imageUri, id) : undefined;
    dispatch({
      type: 'addItem',
      item: { id, name: name.trim(), priceCents, imageUri: storedUri, link: link.trim() || undefined, createdAt: Date.now() },
    });
    router.back();
  }

  return (
    <Sheet title="Add something you want" submitTitle="Add to list" onSubmit={save} error={error}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose a photo" onPress={pickPhoto} style={styles.photo}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Text style={styles.photoText}>+ Add a photo</Text>
        )}
      </Pressable>
      <Field label="Name" placeholder="Denim jacket" value={name} onChangeText={setName} />
      <Field label="Price ($)" placeholder="80" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
      <Field
        label="Link (optional)"
        placeholder="https://"
        autoCapitalize="none"
        keyboardType="url"
        value={link}
        onChangeText={setLink}
      />
      <Text style={ui.label}>Photos stay on your phone.</Text>
    </Sheet>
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
});
