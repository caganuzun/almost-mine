import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Field, Label, ui } from '../components/ui';
import { formatMoney } from '../lib/money';
import { DEFAULT_SHARE, SHARE_CHOICES, checkItem, checkPay, checkShare, firstItemLine, shareLine } from '../lib/onboarding';
import { savePhoto } from '../lib/photoStore';
import { newId, useAppStore } from '../store/AppStore';
import { colors, fonts, radius } from '../theme';

const STEPS = 3;

/** First run: hourly pay, share for wants, first item. Then home. */
export default function Welcome() {
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [pay, setPay] = useState('');
  const [share, setShare] = useState(String(state.settings.sharePct || DEFAULT_SHARE));
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();

  const payCheck = checkPay(pay);
  const shareCheck = checkShare(share);
  const hourlyCents = payCheck.ok ? payCheck.value : 0;
  const sharePct = shareCheck.ok ? shareCheck.value : DEFAULT_SHARE;
  const itemCheck = checkItem(name, price);

  function go(to: number) {
    setError(null);
    setStep(to);
  }

  function next() {
    if (step === 0) return payCheck.ok ? go(1) : setError(payCheck.error);
    if (step === 1) return shareCheck.ok ? go(2) : setError(shareCheck.error);
    if (!itemCheck.ok) return setError(itemCheck.error);
    finish(true);
  }

  function finish(withItem: boolean) {
    if (!payCheck.ok || !shareCheck.ok) return go(0);
    const item =
      withItem && itemCheck.ok
        ? { id: newId(), name: itemCheck.value.name, priceCents: itemCheck.value.priceCents, imageUri, createdAt: Date.now() }
        : null;
    dispatch({ type: 'completeOnboarding', settings: { hourlyCents, sharePct }, item, now: Date.now() });
    router.replace('/');
  }

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled && res.assets[0]) setImageUri(await savePhoto(res.assets[0].uri, newId()));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.app, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.top}>
          {step > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => go(step - 1)} style={styles.back}>
              <Text style={styles.backText}>‹</Text>
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={[styles.dot, i <= step && styles.dotOn]} />
            ))}
          </View>
          <View style={styles.back} />
        </View>

        {step === 0 && (
          <>
            <View style={styles.hero}>
              <Label color={colors.blueSub}>Almost Mine</Label>
              <Text style={styles.heroTitle}>Your shifts,{'\n'}turned into{'\n'}things you want.</Text>
              <Text style={styles.heroSub}>Work, and watch it fill up. No bank link, just simple math.</Text>
            </View>
            <View style={ui.tile}>
              <Text style={styles.q}>What do you make an hour?</Text>
              <Field
                label="Hourly pay ($)"
                placeholder="18.50"
                keyboardType="decimal-pad"
                value={pay}
                onChangeText={(t) => {
                  setPay(t);
                  setError(null);
                }}
                autoFocus={Platform.OS !== 'web'}
                accessibilityLabel="Hourly pay in dollars"
              />
              <Label>Stays on your phone. Change it anytime.</Label>
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <View style={ui.tile}>
              <Text style={styles.q}>How much goes to your wants?</Text>
              <Label>Rent and bills come first. This is the fun part.</Label>
              <View style={styles.chips}>
                {SHARE_CHOICES.map((pct) => {
                  const on = shareCheck.ok && shareCheck.value === pct;
                  return (
                    <Pressable
                      key={pct}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${pct} percent`}
                      onPress={() => {
                        setShare(String(pct));
                        setError(null);
                      }}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      <Text style={[styles.chipText, on && { color: '#fff' }]}>{pct}%</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Field
                label="Or type your own (%)"
                keyboardType="number-pad"
                value={share}
                onChangeText={(t) => {
                  setShare(t);
                  setError(null);
                }}
                accessibilityLabel="Share for wants in percent"
              />
            </View>
            <View style={styles.preview}>
              <Label color={colors.blueSub}>
                {sharePct}% of {formatMoney(hourlyCents, { whole: true })}/hr
              </Label>
              <Text style={styles.previewText}>{shareLine(hourlyCents, sharePct)}</Text>
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.h1}>What are you working toward?</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose a photo" onPress={pickPhoto} style={styles.photo}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={styles.photoText}>+ Add a photo</Text>
              )}
            </Pressable>
            <View style={styles.row}>
              <View style={{ flex: 3 }}>
                <Field
                  label="Name"
                  placeholder="Sneakers"
                  value={name}
                  onChangeText={(t) => {
                    setName(t);
                    setError(null);
                  }}
                />
              </View>
              <View style={{ flex: 2 }}>
                <Field
                  label="Price ($)"
                  placeholder="120"
                  keyboardType="decimal-pad"
                  value={price}
                  onChangeText={(t) => {
                    setPrice(t);
                    setError(null);
                  }}
                />
              </View>
            </View>
            {itemCheck.ok && hourlyCents > 0 && (
              <View style={styles.preview}>
                <Text style={styles.previewText}>{firstItemLine(itemCheck.value.priceCents, hourlyCents, sharePct)}</Text>
              </View>
            )}
          </>
        )}

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Button title={step === 0 ? "Let's go" : step === 1 ? 'Next' : 'Start filling it'} onPress={next} />
        {step === 0 && (
          <Text style={styles.legal}>
            By going on you agree to the{' '}
            <Text accessibilityRole="link" style={styles.legalLink} onPress={() => router.push('/terms')}>
              Terms
            </Text>{' '}
            and{' '}
            <Text accessibilityRole="link" style={styles.legalLink} onPress={() => router.push('/privacy')}>
              Privacy policy
            </Text>
            .
          </Text>
        )}
        {step === 2 && (
          <Pressable accessibilityRole="button" onPress={() => finish(false)} style={styles.skip}>
            <Text style={styles.skipText}>I will add one later</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  legal: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.sub, textAlign: 'center', paddingHorizontal: 12 },
  legalLink: { fontFamily: fonts.bold, color: colors.blue },
  app: { paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center', flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink, marginTop: -4 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 6, borderRadius: 3, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.blue },
  hero: { backgroundColor: colors.blue, borderRadius: radius.photo, padding: 20, gap: 10, minHeight: 240, justifyContent: 'flex-end' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 34, lineHeight: 38, letterSpacing: -1.2, color: '#fff' },
  heroSub: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.blueSub },
  h1: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.8, color: colors.ink, paddingHorizontal: 4 },
  q: { fontFamily: fonts.extrabold, fontSize: 20, letterSpacing: -0.4, color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  chip: { flex: 1, minHeight: 48, borderRadius: radius.input, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.blue },
  chipText: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.ink },
  preview: { backgroundColor: colors.navy, borderRadius: radius.tile, paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  previewText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: '#fff' },
  row: { flexDirection: 'row', gap: 10 },
  photo: {
    height: 200,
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
  error: { fontFamily: fonts.semibold, color: colors.sub, fontSize: 14, paddingHorizontal: 4 },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub },
});
