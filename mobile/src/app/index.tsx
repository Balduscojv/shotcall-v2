import { Redirect } from 'expo-router';

import { useSession } from '@/lib/session';

/** "/" não tem tela própria: logado vai para Jogos (como o menu do web), senão para o login. */
export default function Index() {
  const { status } = useSession();
  return <Redirect href={status === 'signedIn' ? '/jogos' : '/entrar'} />;
}
