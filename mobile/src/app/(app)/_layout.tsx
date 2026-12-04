import { Stack } from 'expo-router';

import { StackHeader } from '@/components/app-header';
import { ScreenBackdrop } from '@/components/backdrop';
import { usePalette } from '@/theme';

/**
 * Área logada: as abas e, por cima delas, as telas de detalhe (jogo, liga, jogador, perfil de outra
 * pessoa...). Os detalhes abrem de qualquer aba, com o cabeçalho de alambrado e o voltar quadrado.
 */
export default function AppLayout() {
  const c = usePalette();

  return (
    <Stack
      screenLayout={({ children }) => <ScreenBackdrop>{children}</ScreenBackdrop>}
      screenOptions={{
        header: ({ navigation, options, back }) => (
          <StackHeader
            title={typeof options.title === 'string' ? options.title : ''}
            canGoBack={!!back}
            onBack={() => navigation.goBack()}
            transparent={options.headerTransparent === true}
          />
        ),
        contentStyle: { backgroundColor: c.ground },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Detalhes no singular (/jogo, /liga, /jogador) para não cruzar com as pastas das abas. */}
      <Stack.Screen name="jogo/[id]" options={{ title: 'Jogo' }} />
      <Stack.Screen name="jogador/[id]" options={{ title: 'Jogador' }} />
      <Stack.Screen name="liga/[slug]/index" options={{ title: 'Liga' }} />
      <Stack.Screen name="liga/[slug]/editar" options={{ title: 'Editar liga', presentation: 'modal' }} />
      <Stack.Screen name="liga/nova" options={{ title: 'Nova liga', presentation: 'modal' }} />
      <Stack.Screen name="liga/convite/[code]" options={{ title: 'Convite' }} />
      <Stack.Screen name="u/[handle]" options={{ title: '', headerTransparent: true }} />
      <Stack.Screen name="notificacoes" options={{ title: 'Notificações' }} />
      <Stack.Screen name="configuracoes" options={{ title: 'Configurações' }} />
    </Stack>
  );
}
