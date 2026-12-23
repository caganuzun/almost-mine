import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { useAccount } from '../store/Account';
import { useColors } from '../store/Theme';
import { fonts } from '../theme';

// Sign-in links come back here. On the website (Google or email) and for the email link on phones,
// this screen trades the code for a session. Google on phones is finished by the sign-in screen.
export default function AuthCallback() {
  const colors = useColors();
  const { code, via } = useLocalSearchParams<{ code?: string; via?: string }>();
  const handles = Platform.OS === 'web' || via === 'email';
  const { afterSignIn } = useAccount();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!handles || typeof code !== 'string' || started.current) return;
    started.current = true;
    supabase.auth
      .exchangeCodeForSession(code)
      .then(async ({ data, error }) => {
        if (error || !data.session) throw error ?? new Error('no session');
        await afterSignIn(data.session);
        router.replace('/');
      })
      .catch(() => setFailed(true));
  }, [code, afterSignIn, handles]);

  if (!handles || typeof code !== 'string') return <Redirect href="/" />;
  if (failed) return <Redirect href="/sign-in" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 }}>
      <ActivityIndicator color={colors.blue} />
      <Text style={{ color: colors.blue, fontFamily: fonts.semibold }}>Signing you in…</Text>
    </View>
  );
}
