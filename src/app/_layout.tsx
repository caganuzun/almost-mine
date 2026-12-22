import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { requireOptionalNativeModule } from 'expo';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorScreen } from '../components/ErrorScreen';
import { NotificationSync } from '../components/Notifications';
import { AccountProvider } from '../store/Account';
import { AppStoreProvider } from '../store/AppStore';
import { colors, fonts } from '../theme';

// Expo Go has no widget module and expo-widgets throws on import there, so load it only when present.
const WidgetSync: React.ComponentType | null = requireOptionalNativeModule('ExpoWidgets')
  ? (require('../widgets/WidgetSync') as typeof import('../widgets/WidgetSync')).WidgetSync
  : null;

// A crashed screen shows a friendly retry card instead of a blank page.
export const ErrorBoundary = ErrorScreen;

// Keep the blue splash up until the fonts are ready, so there is no blank flash.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  useEffect(() => {
    if (loaded) SplashScreen.hide();
  }, [loaded]);
  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <AccountProvider>
          <NotificationSync />
          {WidgetSync ? <WidgetSync /> : null}
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              headerTitleStyle: { fontFamily: fonts.bold },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="sign-in" options={{ gestureEnabled: false }} />
            <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
            <Stack.Screen name="item" />
            <Stack.Screen name="history" options={{ animation: 'fade' }} />
            <Stack.Screen name="add-item" options={{ presentation: 'modal' }} />
            <Stack.Screen name="edit-item" options={{ presentation: 'modal' }} />
            <Stack.Screen name="log-spend" options={{ presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ animation: 'fade' }} />
            <Stack.Screen name="pay" options={{ presentation: 'modal' }} />
            <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
            <Stack.Screen name="help" />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="terms" />
            <Stack.Screen name="log-skip" options={{ presentation: 'modal' }} />
            <Stack.Screen name="log-shift" options={{ presentation: 'modal' }} />
            <Stack.Screen name="end-shift" options={{ presentation: 'modal' }} />
            <Stack.Screen name="start-shift" options={{ presentation: 'modal' }} />
          </Stack>
        </AccountProvider>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
