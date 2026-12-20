import * as AppleAuthentication from 'expo-apple-authentication';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Field } from '../components/ui';
import { supabase } from '../lib/supabase';
import { authErrorText, looksLikeEmail } from '../lib/sync';
import { useAccount } from '../store/Account';
import { colors, fonts, radius } from '../theme';

WebBrowser.maybeCompleteAuthSession();

type Step = 'start' | 'email' | 'code';

/** The front door: Apple, Google or an email code. "Not now" keeps everything on this phone. */
export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { afterSignIn, skip } = useAccount();
  const [step, setStep] = useState<Step>('start');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<null | 'apple' | 'google' | 'email'>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [appleOk, setAppleOk] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleOk).catch(() => {});
  }, []);

  async function done(run: () => Promise<import('@supabase/supabase-js').Session | null>, kind: 'apple' | 'google' | 'email') {
    setError(null);
    setBusy(kind);
    try {
      const session = await run();
      if (!session) return;
      await afterSignIn(session);
      router.replace('/');
    } catch (e) {
      setError(authErrorText(e));
    } finally {
      setBusy(null);
    }
  }

  function apple() {
    if (Platform.OS !== 'ios') return setNote('Sign in with Apple works in the iPhone app.');
    done(async () => {
      try {
        const cred = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });
        if (!cred.identityToken) throw new Error('no token');
        const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
        if (error) throw error;
        return data.session;
      } catch (e) {
        if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return null;
        throw e;
      }
    }, 'apple');
  }

  function google() {
    if (Platform.OS === 'web') {
      // On the website Google takes over the page and comes back to /auth-callback with a code.
      setError(null);
      setBusy('google');
      supabase.auth
        .signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth-callback` } })
        .then(({ error: e }) => {
          if (e) throw e;
        })
        .catch((e) => {
          setError(authErrorText(e));
          setBusy(null);
        });
      return;
    }
    done(async () => {
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return null;
      const authCode = Linking.parse(res.url).queryParams?.code;
      if (typeof authCode !== 'string') throw new Error('no code');
      const { data: s, error: e2 } = await supabase.auth.exchangeCodeForSession(authCode);
      if (e2) throw e2;
      return s.session;
    }, 'google');
  }

  async function sendCode() {
    if (!looksLikeEmail(email)) return setError('That email looks a little off. Check it once more?');
    setError(null);
    setBusy('email');
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim() });
    setBusy(null);
    if (e) return setError(authErrorText(e));
    setCode('');
    setStep('code');
  }

  function verify() {
    const token = code.replace(/\D/g, '');
    if (token.length < 6) return setError('The code has 6 digits.');
    done(async () => {
      const { data, error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'email' });
      if (e) throw e;
      return data.session;
    }, 'email');
  }

  function notNow() {
    skip();
    router.replace('/');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.app, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.hero}>
          <Image source={require('../../assets/splash-icon.png')} style={styles.logo} contentFit="contain" />
          <Text style={styles.heroTitle}>Almost Mine</Text>
          <Text style={styles.heroSub}>Sign in to keep your list safe and see it on any {Platform.OS === 'web' ? 'device' : 'phone'}.</Text>
        </View>

        {step === 'start' && (
          <View style={{ gap: 10 }}>
            {Platform.OS === 'ios' && appleOk ? (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={radius.button}
                style={{ height: 56 }}
                onPress={apple}
              />
            ) : Platform.OS === 'ios' ? (
              <Provider label="Continue with Apple" mark="" dark onPress={apple} busy={busy === 'apple'} />
            ) : null}
            <Provider label="Continue with Google" mark="G" onPress={google} busy={busy === 'google'} />
            <Provider
              label="Continue with email"
              mark="@"
              onPress={() => {
                setError(null);
                setStep('email');
              }}
            />
          </View>
        )}

        {step === 'email' && (
          <View style={styles.card}>
            <Text style={styles.q}>What&apos;s your email?</Text>
            <Text style={styles.small}>We&apos;ll send a 6-digit code. No password to remember.</Text>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              placeholder="you@mail.com"
              onSubmitEditing={sendCode}
              autoFocus
            />
            <Button title={busy === 'email' ? 'Sending…' : 'Send code'} onPress={sendCode} disabled={busy !== null} />
          </View>
        )}

        {step === 'code' && (
          <View style={styles.card}>
            <Text style={styles.q}>Check your inbox</Text>
            <Text style={styles.small}>We sent a code to {email.trim()}.</Text>
            <Field
              label="6-digit code"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="123456"
              onSubmitEditing={verify}
              autoFocus
            />
            <Button title={busy === 'email' ? 'Signing in…' : 'Sign in'} onPress={verify} disabled={busy !== null} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Link label="Send a new code" onPress={sendCode} />
              <Link label="Use another email" onPress={() => setStep('email')} />
            </View>
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
        {note && !error && <Text style={styles.error}>{note}</Text>}

        <View style={{ flex: 1 }} />
        {step !== 'start' && <Link label="‹ Other ways to sign in" onPress={() => setStep('start')} center />}
        <Link label={Platform.OS === 'web' ? 'Not now, keep it in this browser' : 'Not now, keep it on this phone'} onPress={notNow} center />
        <Text style={styles.fine}>Almost Mine never links to your bank. Your list is only yours.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Provider({ label, mark, onPress, dark, busy }: { label: string; mark: string; onPress: () => void; dark?: boolean; busy?: boolean }) {
  const fg = dark ? '#fff' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [styles.provider, dark && { backgroundColor: '#000' }, pressed && { opacity: 0.85 }]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {mark ? <Text style={[styles.mark, { color: dark ? '#fff' : colors.blue }]}>{mark}</Text> : null}
          <Text style={[styles.providerText, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

function Link({ label, onPress, center }: { label: string; onPress: () => void; center?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.link, center && { alignItems: 'center' }]}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  app: { paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center', flexGrow: 1 },
  hero: {
    backgroundColor: colors.blue,
    borderRadius: radius.photo,
    padding: 20,
    gap: 8,
    minHeight: 280,
    justifyContent: 'flex-end',
  },
  logo: { width: 76, height: 76, marginBottom: 'auto' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 36, lineHeight: 40, letterSpacing: -1.2, color: '#fff' },
  heroSub: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.blueSub },
  provider: {
    minHeight: 56,
    borderRadius: radius.button,
    backgroundColor: colors.tile,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  mark: { fontFamily: fonts.extrabold, fontSize: 19, width: 22, textAlign: 'center' },
  providerText: { fontFamily: fonts.extrabold, fontSize: 16 },
  card: { backgroundColor: colors.tile, borderRadius: radius.tile, padding: 16, gap: 12 },
  q: { fontFamily: fonts.extrabold, fontSize: 20, letterSpacing: -0.4, color: colors.ink },
  small: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.sub, marginTop: -6 },
  error: { fontFamily: fonts.semibold, color: colors.sub, fontSize: 14, paddingHorizontal: 4 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub },
  fine: { fontFamily: fonts.medium, fontSize: 12, color: colors.sub, textAlign: 'center', opacity: 0.8 },
});
