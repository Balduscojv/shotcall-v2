import type { Href } from 'expo-router';

/** Endereços das telas de detalhe (as rotas tipadas pedem pathname + params, não a string montada). */
export const to = {
  game: (id: string | number) => ({ pathname: '/jogo/[id]', params: { id: String(id) } }) as const,
  player: (id: string | number) => ({ pathname: '/jogador/[id]', params: { id: String(id) } }) as const,
  league: (slug: string) => ({ pathname: '/liga/[slug]/index', params: { slug } }) as const,
  leagueEdit: (slug: string) => ({ pathname: '/liga/[slug]/editar', params: { slug } }) as const,
  invite: (code: string) => ({ pathname: '/liga/convite/[code]', params: { code } }) as const,
  user: (handle: string) => ({ pathname: '/u/[handle]', params: { handle } }) as const,
} satisfies Record<string, (arg: never) => Href>;

/**
 * Converte um endereço do site (as notificações trazem `url` do web) na tela do app.
 * Nulo quando não há tela equivalente.
 */
export function appHref(url: string | null): Href | null {
  if (!url) return null;
  const path = url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
  const [a, b, c] = path.split('/').filter(Boolean).map(decodeURIComponent);

  if (a === 'u' && b) return to.user(b);
  if (a === 'ligas' && b === 'convite' && c) return to.invite(c);
  if (a === 'ligas' && b === 'nova') return '/liga/nova';
  if (a === 'ligas' && b) return to.league(b);
  if (a === 'jogos' && b) return to.game(b);
  if (a === 'jogadores' && b) return to.player(b);
  if (a === 'ligas') return '/ligas';
  if (a === 'jogos') return '/jogos';
  if (a === 'time') return '/time';
  if (a === 'notificacoes') return '/notificacoes';
  if (a === 'configuracoes') return '/configuracoes';
  return null;
}
