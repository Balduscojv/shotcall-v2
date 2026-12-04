// Textos e formatos de exibição, espelhando web/src/lib/labels.ts e web/src/lib/leagues.ts.
import type {
  AccuracyMode,
  Competition,
  CosmeticSlot,
  LeagueRole,
  Rarity,
  StandingsBoard,
  StandingsPeriod,
  Tier,
} from './types';

export const tierLabel: Record<Tier, string> = {
  SILVER: 'Prata',
  GOLD: 'Ouro',
  DIAMOND: 'Diamante',
  PERFECT: 'Perfeito',
};

/** Fundo do selo de nível (tierColor do web: bg-muted, bg-yellow, bg-cyan, bg-lime). */
export const tierColor: Record<Tier, string> = {
  SILVER: '#c9ccd6',
  GOLD: '#ffc83d',
  DIAMOND: '#22d3ee',
  PERFECT: '#c6ff3d',
};

export const modeLabel: Record<AccuracyMode, string> = {
  GAME: 'Jogos',
  WEEK: 'Semana',
  SEASON: 'Temporada',
  BRACKET: 'Chave',
};

export const marginLabel: Record<string, string> = {
  M1_5: 'por 1–5',
  M6_10: 'por 6–10',
  M11_15: 'por 11–15',
  M16_PLUS: 'por 16+',
};

export const competitionLabel: Record<Competition, string> = { FANTASY: 'Fantasy', SHOTCALL: 'Shot calls' };
export const leagueRoleLabel: Record<LeagueRole, string> = { OWNER: 'Dono', ADMIN: 'Admin', MEMBER: 'Membro' };
export const boardLabel: Record<StandingsBoard, string> = { fantasy: 'Fantasy', patrimony: 'Patrimônio', shotcall: 'Shot calls' };
export const standingsPeriodLabel: Record<StandingsPeriod, string> = { round: 'Rodada', month: 'Mês', season: 'Temporada' };

/** Cores do escudo: as da marca (globals.css). */
export const crestColors = ['#FF5A1F', '#FF3D7F', '#8B5CF6', '#22D3EE', '#C6FF3D', '#FFC83D', '#10B981', '#F6F4EE'];

const one = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const money = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Pontuação na unidade do quadro: "212,4", "F$ 104,50" ou "38". */
export function formatScore(board: StandingsBoard, score: number | null): string {
  if (score === null) return '—';
  if (board === 'patrimony') return `F$ ${money.format(score)}`;
  if (board === 'shotcall') return String(Math.round(score));
  return one.format(score);
}

export const rarityLabel: Record<Rarity, string> = { COMMON: 'Comum', RARE: 'Raro', EPIC: 'Épico', LEGENDARY: 'Exclusivo' };

export const slotLabel: Record<CosmeticSlot, string> = { BANNER: 'Banner', FRAME: 'Moldura', TITLE: 'Título' };
export const slotHint: Record<CosmeticSlot, string> = {
  BANNER: 'Fundo do topo do perfil',
  FRAME: 'Contorno da foto de perfil',
  TITLE: 'Aparece ao lado do seu @',
};
export const cosmeticSlots: CosmeticSlot[] = ['BANNER', 'FRAME', 'TITLE'];

/** De onde o prêmio veio (o `source` do catálogo). */
export const sourceLabel: Record<string, string> = {
  SIGNUP: 'Boas-vindas',
  SPECIAL: 'Exclusivo',
  GAME: 'Palpites de jogo',
  WEEK: 'Cartela da semana',
  SEASON: 'Temporada',
  BRACKET: 'Chave dos playoffs',
  LEAGUE: 'Liga',
};

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' });
const monthYearFmt = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

export const formatDay = (iso: string) => dateFmt.format(new Date(iso)).replace('.', '');
export const formatMonthYear = (iso: string) => monthYearFmt.format(new Date(iso));
export const formatRate = (rate: number) => `${Math.round(rate * 100)}%`;

/** "Liga do Rachão" → "LR". Ignora preposições curtas ("do", "da"). */
export function crestInitials(name: string): string {
  const words = name.split(/\s+/).filter((w) => w.length > 2 || /^[A-Z0-9]/.test(w));
  return (words.length ? words : name.split(/\s+/))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

/** Texto preto ou branco no escudo, o que tiver mais contraste com a cor. */
export function crestInk(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#0A0A0A' : '#F6F4EE';
}

/** Texto escuro em cor clara, claro em cor escura (luminância relativa do WCAG). */
export function readableOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#0a0a0a' : '#f6f4ee';
}

/** Mistura a cor com preto (color-mix(in srgb, cor X%, #0a0a0a) do web). */
export function darken(hex: string, keep: number): string {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mixed = ch.map((v) => Math.round(v * keep + 10 * (1 - keep)));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
