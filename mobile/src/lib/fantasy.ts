// Formatação e regras de exibição do fantasy e do shot call (web/src/lib/fantasy.ts e shotcalls.ts).
import type { FantasyPosition, FantasySlot, MarginBand, PlayerRole, ShotCallMarket, Tier } from './types';

/** Vagas na quadra: um jogador de cada posição (config/fantasy.php, lineup). */
export const slots: FantasySlot[] = ['PG', 'SG', 'SF', 'PF', 'C'];
export const positionLabel: Record<FantasyPosition, string> = { G: 'Armador', F: 'Ala', C: 'Pivô' };
export const positionPlural: Record<FantasyPosition, string> = { G: 'Armadores', F: 'Alas', C: 'Pivôs' };

export const roleLabel: Record<PlayerRole, string> = { PG: 'Armador', SG: 'Ala-armador', SF: 'Ala', PF: 'Ala-pivô', C: 'Pivô' };
/** Sigla do jogador: a detalhada, ou a genérica se ainda não tiver. */
export const roleOf = (p: { role: PlayerRole | null; position: FantasyPosition }): PlayerRole =>
  p.role ?? (p.position === 'G' ? 'SG' : p.position === 'F' ? 'SF' : 'C');

const money = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const one = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "F$ 11,60" */
export const fmoney = (v: number) => `F$ ${money.format(v)}`;
/** "▲ 1,20" / "▼ 0,40" / "" */
export const fvariation = (v: number) => (v > 0 ? `▲ ${money.format(v)}` : v < 0 ? `▼ ${money.format(-v)}` : '');
/** "38,4" */
export const fpoints = (v: number) => one.format(v);

const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/New_York' });
/** "9 a 15 de novembro" (dias da NBA, horário de Nova York) */
export function roundSpan(startsAt: string, endsAt: string): string {
  const [a, b] = [dayFmt.format(new Date(startsAt)), dayFmt.format(new Date(endsAt))];
  const [da, ma] = a.split(' de ');
  const [db, mb] = b.split(' de ');
  return ma === mb ? `${da} a ${db} de ${mb}` : `${a} a ${b}`;
}

// ---------- Shot call ----------

export const bands: MarginBand[] = ['M1_5', 'M6_10', 'M11_15', 'M16_PLUS'];

export const bandLabel: Record<MarginBand, string> = { M1_5: '1–5', M6_10: '6–10', M11_15: '11–15', M16_PLUS: '16+' };

export const marketLabel: Record<ShotCallMarket, string> = { winner: 'Vencedor', margin: 'Margem', mvp: 'MVP do jogo' };
export const marketPoints: Record<ShotCallMarket, number> = { winner: 1, margin: 2, mvp: 3 };

/** Níveis do modo jogo (app/Services/ShotCalls/TierPolicy.php). */
const tierSteps: { tier: Tier; rate: number }[] = [
  { tier: 'SILVER', rate: 0.7 },
  { tier: 'GOLD', rate: 0.8 },
  { tier: 'DIAMOND', rate: 0.9 },
  { tier: 'PERFECT', rate: 1 },
];

/** Próximo nível acima da taxa atual, e quantos pontos percentuais faltam. */
export function nextTier(rate: number): { tier: Tier; gap: number } | null {
  const next = tierSteps.find((s) => rate < s.rate);
  return next ? { tier: next.tier, gap: Math.ceil((next.rate - rate) * 100) } : null;
}

const avgFmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formatAverage = (avg: number | null) => (avg === null ? 'sem jogos ainda' : `${avgFmt.format(avg)} pts fantasy/jogo`);

// ---------- Notificações ----------

// O Hermes (motor JS do app) não tem Intl.RelativeTimeFormat, então o texto é montado aqui,
// com o mesmo resultado do web ("há 5 minutos", "ontem", "semana passada").
const steps: [plural: string, seconds: number, last: string][] = [
  ['anos', 365 * 24 * 3600, 'ano passado'],
  ['meses', 30 * 24 * 3600, 'mês passado'],
  ['semanas', 7 * 24 * 3600, 'semana passada'],
  ['dias', 24 * 3600, 'ontem'],
  ['horas', 3600, 'há 1 hora'],
  ['minutos', 60, 'há 1 minuto'],
];

/** "há 5 minutos", "ontem", "agora". */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  for (const [many, size, last] of steps) {
    if (seconds >= size) {
      const n = Math.round(seconds / size);
      return n === 1 ? last : `há ${n} ${many}`;
    }
  }
  return 'agora';
}
