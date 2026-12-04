import { ProfileView } from '@/components/profile/profile-view';
import { useSession } from '@/lib/session';

/** Aba Perfil: o próprio perfil. Tema e sair ficam em Configurações (engrenagem no cabeçalho). */
export default function ProfileScreen() {
  const { user } = useSession();
  if (!user?.handle) return null;
  return <ProfileView handle={user.handle} initial={user} underHeader />;
}
