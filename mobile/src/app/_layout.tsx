import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Bungee_400Regular } from '@expo-google-fonts/bungee';
import {
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, useColorScheme, View } from 'react-native';

import { IntroVideo } from '@/components/intro-video';
import { SessionProvider, useSession } from '@/lib/session';
import { ThemePreferenceProvider } from '@/lib/theme-preference';
import { usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

// Volta a buscar os dados quando o app volta do segundo plano, e pausa os intervalos (ao vivo)
// enquanto está escondido (o visibilitychange do AutoRefresh do web).
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Bungee_400Regular,
    Anton_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  return (
    <QueryClientProvider client={queryClient}>
      <ThemePreferenceProvider>
        <SessionProvider>
          <Shell fontsReady={fontsLoaded || !!fontError} />
        </SessionProvider>
      </ThemePreferenceProvider>
    </QueryClientProvider>
  );
}

/**
 * A abertura em vídeo cobre a tela enquanto as fontes e a sessão carregam por baixo.
 * A tela de abertura nativa (splash) só sai quando há algo para mostrar: o vídeo ou o app pronto.
 */
function Shell({ fontsReady }: { fontsReady: boolean }) {
  const { status } = useSession();
  const appReady = fontsReady && status !== 'loading';
  const [introVisible, setIntroVisible] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (introVisible || (introDone && appReady)) SplashScreen.hideAsync();
  }, [introVisible, introDone, appReady]);

  const onIntroVisible = useCallback(() => setIntroVisible(true), []);
  const onIntroDone = useCallback(() => setIntroDone(true), []);

  return (
    <View style={styles.root}>
      {appReady ? <Navigation /> : null}
      {introDone ? null : <IntroVideo onVisible={onIntroVisible} onDone={onIntroDone} />}
    </View>
  );
}

function Navigation() {
  const scheme = useColorScheme();
  const c = usePalette();
  const { status } = useSession();

  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: c.brand, background: c.ground, card: c.fence, text: c.fg, border: c.ink },
  };

  return (
    <ThemeProvider value={theme}>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={status === 'signedIn'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'}>
          <Stack.Screen name="entrar" />
          <Stack.Screen name="criar-conta" />
          <Stack.Screen name="esqueci-senha" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
});
