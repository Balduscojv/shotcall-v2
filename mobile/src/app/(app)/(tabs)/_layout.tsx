import { Tabs } from 'expo-router';

import { TabBar } from '@/components/tab-bar';
import { useSession } from '@/lib/session';
import { usePalette } from '@/theme';

/**
 * Abas do app: o mesmo menu principal do web (Jogos, Time, Ligas, Perfil), com a barra própria do
 * ClutchCall no lugar da nativa. Quem é admin ganha a aba Adm (o link "Admin" do menu do web).
 */
export default function TabsLayout() {
  const c = usePalette();
  const { user } = useSession();
  const isAdmin = user?.role === 'admin';

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.ground } }}>
      <Tabs.Screen name="jogos" />
      <Tabs.Screen name="time" />
      <Tabs.Screen name="ligas" />
      <Tabs.Screen name="perfil" />
      <Tabs.Protected guard={isAdmin}>
        <Tabs.Screen name="adm" />
      </Tabs.Protected>
    </Tabs>
  );
}
