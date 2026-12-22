import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing, HowItWorks } from '../components/Drawing';
import { FillPhoto } from '../components/FillPhoto';
import { ShareCoins } from '../components/ShareCoins';
import { bigInputWidth, Button, Field, noOutline } from '../components/ui';
import { DEFAULT_SHARE, checkItem, checkPay } from '../lib/onboarding';
import { savePhoto } from '../lib/photoStore';
import { newId, useAppStore } from '../store/AppStore';
import { colors, fonts, radius } from '../theme';

const STEPS = 4;
const DEMO_PCTS = [10, 40, 70, 100];

/** The whole idea without reading: a gift that fills up, over and over. */
function Demo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % DEMO_PCTS.length), i === DEMO_PCTS.length - 1 ? 2600 : 1300);
    return () => clearTimeout(t);
  }, [i]);
  return <FillPhoto name="Gift" pct={DEMO_PCTS[i]} height={300} />;
}

/** First run: what it does, first item, hourly pay, share for wants. Then home. */
export default function Welcome() {
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [pay, setPay] = useState('');
  const [sharePct, setSharePct] = useState(state.settings.sharePct || DEFAULT_SHARE);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [skipped, setSkipped] = useState(false);

  const payCheck = checkPay(pay);
  const itemCheck = checkItem(name, price);

  function go(to: number) {
    setError(null);
    setStep(to);
  }

  function next() {
    if (step === 0) return go(1);
    if (step === 1) {
      if (!itemCheck.ok) return setError(itemCheck.error);
      setSkipped(false);
      return go(2);
    }
    if (step === 2) return payCheck.ok ? go(3) : setError(payCheck.error);
    finish();
  }

  function finish() {
    if (!payCheck.ok) return go(2);
    const item =
      !skipped && itemCheck.ok
        ? { id: newId(), name: itemCheck.value.name, priceCents: itemCheck.value.priceCents, imageUri, createdAt: Date.now() }
        : null;
    dispatch({ type: 'completeOnboarding', settings: { hourlyCents: payCheck.value, sharePct }, item, now: Date.now() });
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
          <View style={styles.center}>
            <Demo />
            <HowItWorks />
            <Text accessibilityRole="header" style={styles.h1}>
              Work. Fill it up. Get it.
            </Text>
          </View>
        )}

        {step === 1 && (
          <>
            <Text accessibilityRole="header" style={styles.h1}>
              What do you want?
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose a photo" onPress={pickPhoto} style={styles.photo}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <>
                  <Drawing name="photo" size={96} />
                  <Text style={styles.photoText}>Add a photo</Text>
                </>
              )}
            </Pressable>
            <View style={styles.row}>
              <View style={{ flex: 3 }}>
                <Field
                  label="What is it?"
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
                  label="How much? ($)"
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
          </>
        )}

        {step === 2 && (
          <View style={styles.center}>
            <View style={styles.pic}>
              <Drawing name="work" size={110} />
            </View>
            <Text accessibilityRole="header" style={styles.h1}>
              One hour of work pays…
            </Text>
            <View style={styles.payRow}>
              <Text style={styles.payText}>$</Text>
              <TextInput
                accessibilityLabel="Hourly pay in dollars"
                placeholder="18"
                placeholderTextColor="#BDB5A9"
                keyboardType="decimal-pad"
                value={pay}
                onChangeText={(t) => {
                  setPay(t);
                  setError(null);
                }}
                autoFocus={Platform.OS !== 'web'}
                style={[styles.payText, styles.payInput, { width: bigInputWidth(pay, 46) }]}
              />
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.center}>
            <View style={styles.pic}>
              <Drawing name="save" size={110} />
            </View>
            <Text accessibilityRole="header" style={styles.h1}>
              How much for fun?
            </Text>
            <Text style={styles.small}>Tap a coin. The rest is for rent and bills.</Text>
            <ShareCoins pct={sharePct} onChange={setSharePct} />
          </View>
        )}

        <View style={{ flexGrow: 1 }} />
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Button title={step === 0 ? "Let's go" : step === 3 ? 'Done' : 'Next'} onPress={next} style={{ minHeight: 66 }} />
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
        {step === 1 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSkipped(true);
              go(2);
            }}
            style={styles.skip}
          >
            <Text style={styles.skipText}>Skip</Text>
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
  center: { gap: 20 },
  pic: { alignItems: 'center', marginTop: 12 },
  h1: { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -1, color: colors.ink, textAlign: 'center' },
  small: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 23, color: colors.sub, textAlign: 'center', marginTop: -10 },
  payRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  payText: { fontFamily: fonts.extrabold, fontSize: 72, letterSpacing: -2, color: colors.ink },
  payInput: { ...noOutline, paddingVertical: 0, paddingHorizontal: 6 },
  row: { flexDirection: 'row', gap: 10 },
  photo: {
    height: 230,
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
  error: { fontFamily: fonts.bold, color: colors.blue, fontSize: 16, textAlign: 'center' },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub },
});
