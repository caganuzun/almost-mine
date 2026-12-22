import { Image } from 'expo-image';
import { useRef, useState, type Ref } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { CELEBRATE_LINE } from '../lib/celebrate';
import { formatMoney } from '../lib/money';
import { CARD_H, CARD_W, SHARE_BRAND, SHARE_TAGLINE, shareHeadline, workHoursFor } from '../lib/shareCard';
import { canShareCard, shareCardImage, type CardNode } from '../lib/shareImage';
import type { Item, Settings } from '../lib/types';
import { fonts, themes } from '../theme';
import { Button } from './ui';

// The shared picture looks the same in both themes.
const c = themes.light;

type CardProps = { item: Item; hours: number | null; width: number; ref?: Ref<CardNode> };

/** Story-sized (9:16) card: the item photo in full color, the hours it took, and the brand. */
export function ShareCard({ item, hours, width, ref }: CardProps) {
  const k = width / CARD_W;
  const z = (n: number) => Math.round(n * k * 10) / 10;
  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.card, { width, height: width * (CARD_H / CARD_W), paddingHorizontal: z(18), paddingTop: z(34), paddingBottom: z(40), gap: z(16) }]}
      accessibilityLabel={`${shareHeadline(hours)} ${item.name}`}
    >
      <View style={[styles.photo, { borderRadius: z(26) }]}>
        {item.imageUri ? (
          <Image source={{ uri: item.imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
            <Text style={[styles.placeholderText, { fontSize: z(120) }]}>{item.name.slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        <View style={[styles.badge, { top: z(14), borderRadius: z(999), paddingVertical: z(8), paddingHorizontal: z(14) }]}>
          <Text style={[styles.badgeText, { fontSize: z(16) }]}>{CELEBRATE_LINE}</Text>
        </View>
        <View style={[styles.tag, { left: z(12), bottom: z(12), right: z(12), borderRadius: z(14), padding: z(10) }]}>
          <Text style={[styles.tagName, { fontSize: z(17) }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.tagPrice, { fontSize: z(15) }]}>{formatMoney(item.priceCents, { whole: true })}</Text>
        </View>
      </View>
      {/* Top and bottom padding keep text clear of story app bars. */}
      <View style={{ gap: z(6) }}>
        <Text style={[styles.headline, { fontSize: z(34), lineHeight: z(38), letterSpacing: z(-1) }]}>{shareHeadline(hours)}</Text>
        <Text style={[styles.tagline, { fontSize: z(15) }]}>{SHARE_TAGLINE}</Text>
      </View>
      <View style={styles.footer}>
        <View style={[styles.mark, { width: z(22), height: z(22), borderRadius: z(7) }]}>
          <View style={[styles.markFill, { borderBottomLeftRadius: z(7), borderBottomRightRadius: z(7) }]} />
        </View>
        <Text style={[styles.brand, { fontSize: z(17) }]}>{SHARE_BRAND}</Text>
      </View>
    </View>
  );
}

type ButtonProps = { item: Item; settings: Pick<Settings, 'hourlyCents' | 'sharePct'>; style?: ViewStyle };

/** "Share it" button: opens a preview of the card and shares it as an image (iOS and Android). */
export function ShareCardButton({ item, settings, style }: ButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const ref = useRef<CardNode>(null);
  const { width, height } = useWindowDimensions();

  if (!canShareCard) return null;

  const hours = workHoursFor(item.priceCents, settings);
  // Fit the 9:16 card on screen with room for the buttons.
  const cardW = Math.min(width - 48, (height - 220) * (CARD_W / CARD_H), 400);

  async function share() {
    setBusy(true);
    setNote(null);
    try {
      await shareCardImage(ref);
    } catch {
      setNote("Couldn't share the card. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button title="Share it" kind="secondary" onPress={() => setOpen(true)} style={style} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.backdrop}>
          <ShareCard ref={ref} item={item} hours={hours} width={cardW} />
          <View style={[styles.actions, { width: cardW }]}>
            <Button title={busy ? 'Getting it ready…' : 'Share'} onPress={share} disabled={busy} style={{ flex: 2 }} />
            <Button title="Close" kind="secondary" onPress={() => setOpen(false)} style={{ flex: 1 }} />
          </View>
          {note ? <Text style={styles.note}>{note}</Text> : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: c.blue, overflow: 'hidden' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: c.photoBg },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.soft },
  placeholderText: { fontFamily: fonts.extrabold, color: c.blue },
  badge: { position: 'absolute', alignSelf: 'center', backgroundColor: c.mintStrong },
  badgeText: { fontFamily: fonts.extrabold, color: c.ink },
  tag: { position: 'absolute', backgroundColor: '#fff', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  tagName: { flex: 1, fontFamily: fonts.bold, color: c.ink },
  tagPrice: { fontFamily: fonts.bold, color: c.blue },
  headline: { fontFamily: fonts.extrabold, color: '#fff' },
  tagline: { fontFamily: fonts.semibold, color: c.blueSub },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden', justifyContent: 'flex-end' },
  markFill: { height: '70%', backgroundColor: '#fff' },
  brand: { fontFamily: fonts.extrabold, color: '#fff', letterSpacing: -0.4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(11,20,48,0.92)', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  actions: { flexDirection: 'row', gap: 10 },
  note: { fontFamily: fonts.semibold, fontSize: 14, color: '#fff' },
});
