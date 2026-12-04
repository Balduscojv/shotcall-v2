import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';

/** Igual ao web (ThemeScope/ThemeToggle): "dark" (padrão), "light" ou "system" (Auto, segue o sistema). */
export type ThemePreference = 'dark' | 'light' | 'system';

const THEME_KEY = 'clutchcall.theme';

function apply(pref: ThemePreference) {
  // Muda o tema do app inteiro, inclusive abas, cabeçalhos e teclado nativos.
  Appearance.setColorScheme(pref === 'system' ? 'unspecified' : pref);
}

// O padrão do ClutchCall é o escuro, mesmo com o sistema no claro. Aplica já, antes de ler o salvo.
apply('dark');

type ThemeContextValue = { preference: ThemePreference; setPreference: (pref: ThemePreference) => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>('dark');

  useEffect(() => {
    SecureStore.getItemAsync(THEME_KEY).then((saved) => {
      if (saved === 'light' || saved === 'system' || saved === 'dark') {
        apply(saved);
        setPref(saved);
      }
    });
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    apply(pref);
    setPref(pref);
    void SecureStore.setItemAsync(THEME_KEY, pref);
  }, []);

  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePreference(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemePreference fora do ThemePreferenceProvider');
  return ctx;
}
