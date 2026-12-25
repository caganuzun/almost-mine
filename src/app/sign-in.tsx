import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OpenInBrowser } from '../components/OpenInBrowser';
import { Wordmark } from '../components/Wordmark';
import { Button, Field } from '../components/ui';
import { currentPlace } from '../lib/browser';
import { supabase } from '../lib/supabase';
import { authErrorText, looksLikeEmail } from '../lib/sync';
import { useAccount } from '../store/Account';
import { useAppStore } from '../store/AppStore';
import { themed, useColors } from '../store/Theme';
import { fonts, radius } from '../theme';

WebBrowser.maybeCompleteAuthSession();

type Step = 'start' | 'email' | 'sent';

/** Apple, Google or an email link. Optional: "Not now" keeps everything on this phone. */
export default function SignIn() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { afterSignIn } = useAccount();
  const { state } = useAppStore();
  const [place] = useState(currentPlace);
  const [step, setStep] = useState<Step>('start');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<null | 'apple' | 'google' | 'email'>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [appleOk, setAppleOk] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios')
      AppleAuthentication.isAvailableAsync()
        .then(setAppleOk)
        .catch(() => {});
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
          requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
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

  async function sendLink() {
    if (!looksLikeEmail(email)) return setError('That email looks a little off. Check it once more?');
    setError(null);
    setBusy('email');
    // The email holds a sign-in link. It opens the app (or this website) at /auth-callback,
    // which finishes the sign-in. Supabase's built-in mailer can't send codes without custom SMTP.
    const emailRedirectTo =
      Platform.OS === 'web'
        ? `${window.location.origin}/auth-callback?via=email`
        : Linking.createURL('auth-callback', { queryParams: { via: 'email' } });
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo } });
    setBusy(null);
    if (e) return setError(authErrorText(e));
    setStep('sent');
  }

  function notNow() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.app, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.hero}>
          <Wordmark />
          <Text style={styles.heroSub}>The stuff you want, one shift at a time.</Text>
        </View>

        {step === 'start' && <View style={{ flex: 1 }} />}
        {step === 'start' && place.inApp ? (
          <View style={{ gap: 10 }}>
            <OpenInBrowser phone={place.phone} />
            <Link label="Not now" onPress={notNow} center />
          </View>
        ) : step === 'start' ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.q}>{state.onboarded ? 'Keep your list safe with' : 'Bring back your list with'}</Text>
            {Platform.OS === 'ios' && appleOk ? (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={radius.button}
                style={{ height: 56 }}
                onPress={apple}
              />
            ) : Platform.OS === 'ios' ? (
              <Provider label="Apple" mark="" dark onPress={apple} busy={busy === 'apple'} />
            ) : null}
            <Provider label="Google" mark="G" onPress={google} busy={busy === 'google'} />
            <Provider
              label="Email"
              mark="@"
              onPress={() => {
                setError(null);
                setStep('email');
              }}
            />
            <Link label="Not now" onPress={notNow} center />
          </View>
        ) : null}

        {step === 'email' && (
          <View style={styles.card}>
            <Text style={styles.q}>What&apos;s your email?</Text>
            <Text style={styles.small}>We&apos;ll email you a sign-in link. No password to remember.</Text>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              placeholder="you@mail.com"
              onSubmitEditing={sendLink}
              autoFocus
            />
            <Button title={busy === 'email' ? 'Sending…' : 'Send link'} onPress={sendLink} disabled={busy !== null} />
          </View>
        )}

        {step === 'sent' && (
          <View style={styles.card}>
            <Text style={styles.q}>Check your inbox</Text>
            <Text style={styles.small}>
              We sent a sign-in link to {email.trim()}. Open it on this {Platform.OS === 'web' ? 'computer' : 'phone'} and you&apos;re in.
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Link label="Send it again" onPress={sendLink} />
              <Link label="Use another email" onPress={() => setStep('email')} />
            </View>
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
        {note && !error && <Text style={styles.error}>{note}</Text>}

        {step !== 'start' && <View style={{ flex: 1 }} />}
        {step !== 'start' && <Link label="‹ Other ways to sign in" onPress={() => setStep('start')} center />}
        <Text style={styles.fine}>We never touch your bank.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Provider({
  label,
  mark,
  onPress,
  dark,
  busy,
}: {
  label: string;
  mark: string;
  onPress: () => void;
  dark?: boolean;
  busy?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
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
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.link, center && { alignItems: 'center' }]}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  app: { paddingHorizontal: 16, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center', flexGrow: 1 },
  hero: { gap: 14, paddingTop: 36, paddingBottom: 28 },
  heroSub: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26, color: colors.ink },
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
  q: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.ink },
  small: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: colors.sub, marginTop: -6 },
  error: { fontFamily: fonts.semibold, color: colors.error, fontSize: 14, paddingHorizontal: 4 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 15, color: colors.sub },
  fine: { fontFamily: fonts.medium, fontSize: 12, color: colors.sub, textAlign: 'center', opacity: 0.8 },
}));
