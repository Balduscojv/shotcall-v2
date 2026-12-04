import { Stack } from 'expo-router';

import { AppHeader } from '@/components/app-header';
import { ScreenBackdrop } from '@/components/backdrop';
import { usePalette } from '@/theme';

/**
 * Pilha de navegação de uma aba. O topo é o cabeçalho de alambrado com a marca e o sino (o mesmo
 * do web), e toda tela fica sobre o concreto. Cada aba tem a sua pilha para as telas que ela abrir.
 */
export function TabStack({ settings = false }: { /** Engrenagem de Configurações no cabeçalho (aba Perfil). */ settings?: boolean }) {
  const c = usePalette();

  return (
    <Stack
      screenLayout={({ children }) => <ScreenBackdrop>{children}</ScreenBackdrop>}
      screenOptions={{
        header: () => <AppHeader settings={settings} />,
        contentStyle: { backgroundColor: c.ground },
      }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
