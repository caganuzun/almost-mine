import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Drawing } from '../components/Drawing';
import { FillPhoto } from '../components/FillPhoto';
import { ItemForm } from '../components/ItemForm';
import { ShareCoins } from '../components/ShareCoins';
import { bigInputWidth, Button, Icon, noOutline } from '../components/ui';
import { validateItemDraft, type ItemDraft } from '../lib/item';
import { DEFAULT_SHARE, checkPay } from '../lib/onboarding';
import { packWelcomeDraft, readWelcomeDraft, WELCOME_DRAFT_KEY } from '../lib/welcomeDraft';
import { newId, useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

const STEPS = 4;
const DEMO_PCTS = [10, 40, 70, 100];

/** The whole idea without reading: a thing you want that fills up, over and over. */
function Demo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % DEMO_PCTS.length), i === DEMO_PCTS.length - 1 ? 2600 : 1300);
    return () => clearTimeout(t);
  }, [i]);
  return <FillPhoto name="Skateboard" source={require('../../assets/photos/demo.jpg')} pct={DEMO_PCTS[i]} height={340} />;
}

/** First run: what it does, first item, hourly pay, share for wants. Then home. */
export default function Welcome() {
  const colors = useColors();
  const styles = useStyles();
  const { state, dispatch } = useAppStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [pay, setPay] = useState('');
  const [sharePct, setSharePct] = useState(state.settings.sharePct || DEFAULT_SHARE);
  const [draft, setDraft] = useState<ItemDraft>({ name: '', price: '', link: '' });
  const [skipped, setSkipped] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Pick up where they left off if the app was closed halfway.
  useEffect(() => {
    AsyncStorage.getItem(WELCOME_DRAFT_KEY)
      .then((raw) => {
        const d = readWelcomeDraft(raw, STEPS);
        if (!d) return;
        setStep(d.step);
        setDraft(d.item);
        setPay(d.pay);
        setSharePct(d.sharePct);
        setSkipped(d.skipped);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const d = { step, item: draft, pay, sharePct, skipped };
    AsyncStorage.setItem(WELCOME_DRAFT_KEY, packWelcomeDraft(d, Platform.OS === 'web'))
      // Browser storage is small; without the picture it always fits.
      .catch(() => AsyncStorage.setItem(WELCOME_DRAFT_KEY, packWelcomeDraft(d, false)))
      .catch(() => {});
  }, [loaded, step, draft, pay, sharePct, skipped]);

  const payCheck = checkPay(pay);
  const itemCheck = validateItemDraft(draft);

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
    const item = !skipped && itemCheck.ok ? { id: newId(), ...itemCheck.fields, createdAt: Date.now() } : null;
    dispatch({ type: 'completeOnboarding', settings: { hourlyCents: payCheck.value, sharePct }, item, now: Date.now() });
    AsyncStorage.removeItem(WELCOME_DRAFT_KEY).catch(() => {});
    router.replace('/');
  }

  if (!loaded) return null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.app, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.top}>
          {step > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => go(step - 1)} style={styles.back}>
              <Icon name="arrow-back" size={28} color={colors.blue} />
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
            <Text accessibilityRole="header" style={styles.poster}>
              Your boss is buying you this.
            </Text>
            <Text style={styles.small}>You work. It fills up.</Text>
          </View>
        )}

        {step === 1 && (
          <>
            <Text accessibilityRole="header" style={styles.h1}>
              What do you want?
            </Text>
            <ItemForm
              short
              draft={draft}
              error={error}
              onChange={(d) => {
                setDraft(d);
                setError(null);
              }}
            />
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
                placeholderTextColor="#A7AFA6"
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
              How much for the good stuff?
            </Text>
            <Text style={styles.small}>Tap a coin. The rest is for rent and bills.</Text>
            <ShareCoins pct={sharePct} onChange={setSharePct} />
          </View>
        )}

        <View style={{ flexGrow: 1 }} />
        {error && step !== 1 ? (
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

const useStyles = themed((colors) => StyleSheet.create({
  legal: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.sub, textAlign: 'center', paddingHorizontal: 12 },
  legalLink: { fontFamily: fonts.bold, color: colors.blue },
  app: { paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center', flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 6, borderRadius: 3, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.blue },
  center: { gap: 20 },
  pic: { marginTop: 12 },
  h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.blue },
  poster: { fontFamily: fonts.display, fontSize: 42, lineHeight: 50, color: colors.blue },
  small: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 25, color: colors.ink, marginTop: -8 },
  payRow: { flexDirection: 'row', alignItems: 'center' },
  payText: { fontFamily: fonts.display, fontSize: 54, color: colors.ink },
  payInput: { ...noOutline, paddingVertical: 0, paddingHorizontal: 6 },
  error: { fontFamily: fonts.bold, color: colors.error, fontSize: 16, textAlign: 'center' },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.bold, fontSize: 18, color: colors.blue, textDecorationLine: 'underline' },
}));
