import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { useAccount } from '../store/Account';
import { colors, fonts } from '../theme';

// Google sign-in returns here. On phones the sign-in screen finishes the job; on the website
// the whole page went to Google, so this screen trades the code for a session.
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { afterSignIn } = useAccount();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof code !== 'string' || started.current) return;
    started.current = true;
    supabase.auth
      .exchangeCodeForSession(code)
      .then(async ({ data, error }) => {
        if (error || !data.session) throw error ?? new Error('no session');
        await afterSignIn(data.session);
        router.replace('/');
      })
      .catch(() => setFailed(true));
  }, [code, afterSignIn]);

  if (Platform.OS !== 'web' || typeof code !== 'string') return <Redirect href="/" />;
  if (failed) return <Redirect href="/sign-in" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 }}>
      <ActivityIndicator color={colors.blue} />
      <Text style={{ color: colors.blue, fontFamily: fonts.semibold }}>Signing you in…</Text>
    </View>
  );
}
