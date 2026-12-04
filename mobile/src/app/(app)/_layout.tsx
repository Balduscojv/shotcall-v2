import { Stack } from 'expo-router';

import { fonts, usePalette } from '@/theme';

/**
 * Área logada: as abas e, por cima delas, as telas de detalhe (jogo, liga, jogador, perfil de outra
 * pessoa...). Os detalhes abrem de qualquer aba com o voltar nativo.
 */
export default function AppLayout() {
  const c = usePalette();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.ground },
        headerTitleStyle: { fontFamily: fonts.display, color: c.fg },
        headerTintColor: c.brand,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.ground },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Detalhes no singular (/jogo, /liga, /jogador) para não cruzar com as pastas das abas. */}
      <Stack.Screen name="jogo/[id]" options={{ title: '' }} />
      <Stack.Screen name="jogador/[id]" options={{ title: '' }} />
      <Stack.Screen name="liga/[slug]/index" options={{ title: '' }} />
      <Stack.Screen name="liga/[slug]/editar" options={{ title: 'Editar liga', presentation: 'modal' }} />
      <Stack.Screen name="liga/nova" options={{ title: 'Nova liga', presentation: 'modal' }} />
      <Stack.Screen name="liga/convite/[code]" options={{ title: 'Convite' }} />
      <Stack.Screen name="u/[handle]" options={{ title: '', headerTransparent: true, headerTintColor: '#f6f4ee' }} />
      <Stack.Screen name="notificacoes" options={{ title: 'Notificações' }} />
      <Stack.Screen name="configuracoes" options={{ title: 'Configurações' }} />
    </Stack>
  );
}
