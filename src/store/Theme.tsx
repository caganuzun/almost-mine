import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { readThemeChoice, themeFor, type ThemeChoice } from '../lib/themeChoice';
import { themes, type Colors } from '../theme';

/** Kept per phone, not in the backup: a tablet and a phone can look different. */
const KEY = 'almost-mine/theme/v1';

type Theme = { name: 'light' | 'dark'; choice: ThemeChoice; ready: boolean; choose: (c: ThemeChoice) => void };

const ThemeContext = createContext<Theme>({ name: 'light', choice: 'auto', ready: true, choose: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const phone = useColorScheme();
  const [choice, setChoice] = useState<ThemeChoice>('auto');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => setChoice(readThemeChoice(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const name = themeFor(choice, phone);
  const value = useMemo(
    () => ({
      name,
      choice,
      ready,
      choose: (c: ThemeChoice) => {
        setChoice(c);
        AsyncStorage.setItem(KEY, c).catch(() => {});
      },
    }),
    [name, choice, ready],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export const useIsDark = () => useTheme().name === 'dark';
export const useColors = (): Colors => themes[useTheme().name];

/** Styles for both themes, made once. Returns a hook that gives the current set. */
export function themed<T>(make: (colors: Colors) => T): () => T {
  const sets = { light: make(themes.light), dark: make(themes.dark) };
  return function useThemedStyles() {
    return sets[useTheme().name];
  };
}
