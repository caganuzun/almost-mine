import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { mergeProductInfo, normalizeLink, type ItemDraft } from '../lib/item';
import { canIdentifyPhotos, identifyPhoto } from '../lib/identifyPhoto';
import { parseDollars } from '../lib/money';
import { fetchProductInfo } from '../lib/productPage';
import type { ItemDetails } from '../lib/types';
import { pickPhoto } from '../lib/pickPhoto';
import { useAccount } from '../store/Account';
import { newId } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Drawing } from './Drawing';
import { PhotoBusy } from './PhotoBusy';
import { Button, Field, Icon, useUi } from './ui';

type Props = {
  draft: ItemDraft;
  onChange: (d: ItemDraft) => void;
  error?: string | null;
  /** Leave out brand, type and notes (welcome flow). */ short?: boolean;
  /** Offer to count money they already have. Only for the first thing: money always fills the top of the list. */
  askHave?: boolean;
};

/** Stores fill in name, price and photo on phones. Browsers block that, so there the link comes last. */
const LINK_FIRST = Platform.OS !== 'web';

/** Photo, name, price and link fields. Shared by the add and edit screens. */
export function ItemForm({ draft, onChange, error, short, askHave }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const ui = useUi();
  const set = (patch: Partial<ItemDraft>) => onChange({ ...draft, ...patch });
  const setDetail = (patch: Partial<ItemDetails>) => set({ details: { ...draft.details, ...patch } });
  const { session } = useAccount();
  const [linkOpen, setLinkOpen] = useState(!!draft.link);
  const [haveOpen, setHaveOpen] = useState(!!draft.have);
  const [more, setMore] = useState(!!draft.details);
  const [fetching, setFetching] = useState(false);
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const [guessing, setGuessing] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  // Latest draft, so an answer that arrives later never undoes what the user typed meanwhile.
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  async function fillFromLink() {
    const url = normalizeLink(draft.link);
    if (!url) return setLinkNote("That link doesn't look right. Try something like nike.com/shoe.");
    setFetching(true);
    setLinkNote(null);
    const info = await fetchProductInfo(url);
    setFetching(false);
    if (!info) return setLinkNote("This store didn't share its details. You can type them in.");
    onChange(mergeProductInfo({ ...draft, link: url }, info));
    setLinkNote('Filled in what the store shared. Check the price.');
  }

  async function choosePhoto() {
    const imageUri = await pickPhoto(newId(), setSavingPhoto);
    if (!imageUri) return;
    const withPhoto = { ...latest.current, imageUri };
    latest.current = withPhoto;
    onChange(withPhoto);
    if (!canIdentifyPhotos) return;
    // Free, on-device guess of what it is. Fills only empty fields; silent if it has no idea.
    setGuessing(true);
    const guess = await identifyPhoto(imageUri);
    setGuessing(false);
    if (Object.keys(guess).length) onChange(mergeProductInfo(latest.current, guess));
  }

  // The message goes under the box it is about, not at the bottom of the page.
  const errorAt = !draft.name.trim() ? 'name' : !parseDollars(draft.price) ? 'price' : draft.have?.trim() && parseDollars(draft.have) === null ? 'have' : 'link';
  const linkBlock =
    linkOpen || (errorAt === 'link' && error) ? (
      <>
        <Field
          label="Paste a link"
          error={errorAt === 'link' ? error : null}
          placeholder="nike.com/..."
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          value={draft.link}
          onChangeText={(link) => set({ link })}
        />
        {draft.link.trim() ? (
          <View style={styles.fillRow}>
            <Button
              title={fetching ? 'Looking…' : 'Fill in from link'}
              kind="secondary"
              onPress={fillFromLink}
              disabled={fetching}
              style={{ flex: 1, minHeight: 48 }}
            />
            {fetching ? <ActivityIndicator color={colors.blue} /> : null}
          </View>
        ) : null}
        {linkNote ? <Text style={ui.label}>{linkNote}</Text> : null}
      </>
    ) : (
      <Pressable accessibilityRole="button" onPress={() => setLinkOpen(true)} style={LINK_FIRST ? styles.linkBig : styles.more}>
        {LINK_FIRST ? <Drawing name="store" size={40} /> : <Icon name="link-outline" size={20} color={colors.blue} />}
        <Text style={styles.moreText}>{LINK_FIRST ? 'Paste a store link' : 'Add a link'}</Text>
      </Pressable>
    );

  return (
    <>
      {LINK_FIRST ? linkBlock : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={draft.imageUri ? 'Change photo' : 'Choose a photo'}
        onPress={choosePhoto}
        style={styles.photo}
      >
        {draft.imageUri ? (
          <>
            <Image source={{ uri: draft.imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Text style={styles.badge}>Change photo</Text>
          </>
        ) : (
          <>
            <Drawing name="photo" size={84} />
            <Text style={styles.photoText}>Add a photo</Text>
          </>
        )}
      </Pressable>
      <PhotoBusy visible={savingPhoto} />
      {guessing ? (
        <View style={styles.fillRow}>
          <ActivityIndicator color={colors.blue} />
          <Text style={ui.label}>Taking a look at your photo…</Text>
        </View>
      ) : null}
      <Field
        label="What is it?"
        placeholder="Denim jacket"
        value={draft.name}
        error={errorAt === 'name' ? error : null}
        onChangeText={(name) => set({ name })}
      />
      <Field
        label="How much? ($)"
        placeholder="80"
        keyboardType="decimal-pad"
        value={draft.price}
        error={errorAt === 'price' ? error : null}
        onChangeText={(price) => set({ price })}
      />
      {!askHave ? null : haveOpen ? (
        <Field
          label="How much do you have for it? ($)"
          placeholder="20"
          keyboardType="decimal-pad"
          value={draft.have ?? ''}
          error={errorAt === 'have' ? error : null}
          onChangeText={(have) => set({ have })}
          autoFocus
        />
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setHaveOpen(true)} style={styles.more}>
          <Drawing name="coin" size={26} />
          <Text style={styles.moreText}>I already have some money for it</Text>
        </Pressable>
      )}
      {LINK_FIRST ? null : linkBlock}
      {short ? null : more ? (
        <>
          <Field label="Brand" placeholder="Levi's" value={draft.details?.brand ?? ''} onChangeText={(brand) => setDetail({ brand })} />
          <Field label="Type" placeholder="Jacket" value={draft.details?.kind ?? ''} onChangeText={(kind) => setDetail({ kind })} />
          <Field
            label="Where to buy"
            placeholder="levi.com"
            value={draft.details?.store ?? ''}
            onChangeText={(store) => setDetail({ store })}
          />
          <Field
            label="What it is"
            placeholder="Dark wash, size M"
            multiline
            value={draft.details?.about ?? ''}
            onChangeText={(about) => setDetail({ about })}
            style={[{ minHeight: 72, textAlignVertical: 'top' }]}
          />
        </>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setMore(true)} style={styles.more}>
          <Text style={styles.moreText}>More</Text>
        </Pressable>
      )}
      <Text style={ui.label}>
        {session ? 'Photos are backed up to your account. Other users can\u2019t see them.' : 'Photos stay on this device.'}
      </Text>
    </>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  fillRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  more: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  linkBig: {
    minHeight: 66,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.mint,
  },
  moreText: { fontFamily: fonts.bold, fontSize: 17, color: colors.blue },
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
  photoText: { fontFamily: fonts.bold, color: colors.blue, fontSize: 18, marginTop: 6 },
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
    borderRadius: radius.button,
    overflow: 'hidden',
  },
}));
