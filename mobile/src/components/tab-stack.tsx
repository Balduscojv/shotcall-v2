import { Stack } from 'expo-router';

import { fonts, usePalette } from '@/theme';

/**
 * Pilha de navegação de uma aba: título grande nativo no topo (as abas nativas não têm cabeçalho).
 * Cada aba tem a sua pilha, para as telas que ela abrir (jogo, liga, perfil de alguém) terem voltar.
 */
export function TabStack({ title, bare = true }: { title: string; /** Sem cabeçalho nativo: a tela desenha o próprio título em Bungee, como no web. */ bare?: boolean }) {
  const c = usePalette();

  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerStyle: { backgroundColor: c.ground },
        headerLargeStyle: { backgroundColor: c.ground },
        headerTitleStyle: { fontFamily: fonts.display, color: c.fg },
        headerLargeTitleStyle: { fontFamily: fonts.display, color: c.fg },
        headerTintColor: c.brand,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.ground },
      }}>
      <Stack.Screen name="index" options={{ title, headerShown: !bare }} />
    </Stack>
  );
}
