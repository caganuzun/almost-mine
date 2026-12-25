import { HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorScreen } from '../components/ErrorScreen';
import { NotificationSync } from '../components/Notifications';
import { AccountProvider } from '../store/Account';
import { AppStoreProvider } from '../store/AppStore';
import { ThemeProvider, useColors, useTheme } from '../store/Theme';
import { fonts } from '../theme';
import { WidgetSync } from '../widgets/WidgetSync';

// A crashed screen shows a friendly retry card instead of a blank page.
export const ErrorBoundary = ErrorScreen;

// Keep the splash up until the fonts are ready, so there is no blank flash.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
  });
  if (!loaded) return null;
  return (
    <ThemeProvider>
      <Screens />
    </ThemeProvider>
  );
}

function Screens() {
  const colors = useColors();
  const { name, ready } = useTheme();
  // Wait for the saved theme too, so a dark phone never flashes a light screen.
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = colors.bg;
    // The bar above the website follows the chosen theme.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colors.bg));
  }, [colors]);
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <AccountProvider>
          <NotificationSync />
          <WidgetSync />
          <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              headerTitleStyle: { fontFamily: fonts.bold },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="sign-in" />
            <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
            <Stack.Screen name="item" />
            <Stack.Screen name="history" options={{ animation: 'fade' }} />
            <Stack.Screen name="add-item" options={{ presentation: 'modal' }} />
            <Stack.Screen name="edit-item" options={{ presentation: 'modal' }} />
            <Stack.Screen name="log-spend" options={{ presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ animation: 'fade' }} />
            <Stack.Screen name="pay" options={{ presentation: 'modal' }} />
            <Stack.Screen name="payday" options={{ presentation: 'modal' }} />
            <Stack.Screen name="home-screen" options={{ presentation: 'modal' }} />
            <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
            <Stack.Screen name="help" />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="terms" />
            <Stack.Screen name="log-skip" options={{ presentation: 'modal' }} />
            <Stack.Screen name="log-shift" options={{ presentation: 'modal' }} />
            <Stack.Screen name="add-tips" options={{ presentation: 'modal' }} />
            <Stack.Screen name="end-shift" options={{ presentation: 'modal' }} />
            <Stack.Screen name="start-shift" options={{ presentation: 'modal' }} />
          </Stack>
        </AccountProvider>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
