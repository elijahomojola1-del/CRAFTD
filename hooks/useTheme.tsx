// Light / dark mode for the whole app.
// The choice is 'system' (follow the phone), 'light' or 'dark'. It is saved on the
// device (SecureStore on phones, localStorage on the web) and read back on launch.
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { palettes, type ColorScheme, type Palette } from '../constants/theme';

export type ThemePreference = 'system' | 'light' | 'dark';

type ThemeValue = {
  colors: Palette;
  scheme: ColorScheme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const STORAGE_KEY = 'themePreference';

function isPreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

function readWebPreference(): ThemePreference | null {
  if (Platform.OS !== 'web') return null;
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isPreference(value) ? value : null;
  } catch {
    return null;
  }
}

async function readStoredPreference(): Promise<ThemePreference | null> {
  if (Platform.OS === 'web') return readWebPreference();
  try {
    const value = await SecureStore.getItemAsync(STORAGE_KEY);
    return isPreference(value) ? value : null;
  } catch {
    return null;
  }
}

async function storePreference(preference: ThemePreference): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(STORAGE_KEY, preference);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, preference);
    }
  } catch {
    // Saving is a nicety: if it fails the choice still applies until the app closes.
  }
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const phoneScheme = useColorScheme();
  // Web pages are pre-rendered without knowing the browser's setting, so the first
  // render on the web always uses the default (dark) and the real setting applies
  // right after; otherwise the page would keep the pre-rendered colours.
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => setMounted(true), []);
  const system = mounted ? phoneScheme : null;
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  // Read the saved choice after the first render. (On the web the pages are pre-rendered,
  // so reading it during the first render would not match the pre-rendered HTML.)
  useEffect(() => {
    let cancelled = false;
    readStoredPreference().then((stored) => {
      if (stored && !cancelled) setPreferenceState(stored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    storePreference(next);
  }, []);

  const scheme: ColorScheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;

  const value = useMemo(
    () => ({ colors: palettes[scheme], scheme, preference, setPreference }),
    [scheme, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// The active palette and the user's choice. Use it in every component that draws colour.
export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
