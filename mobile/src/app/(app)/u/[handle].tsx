import { Stack, useLocalSearchParams } from 'expo-router';

import { ProfileView } from '@/components/profile/profile-view';

/** Perfil de outra pessoa (web: /u/[handle]). O cabeçalho é transparente sobre o banner. */
export default function UserScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <ProfileView handle={handle} />
    </>
  );
}
