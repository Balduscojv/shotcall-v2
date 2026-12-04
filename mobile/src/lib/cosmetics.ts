// Como cada prêmio é desenhado no app, espelhando web/src/lib/cosmetics.ts (que usa classes de globals.css).
// A chave é o `asset_key` do catálogo (database/seeders/CosmeticSeeder.php). Prêmio criado pela moderação
// vem com imagem (banner) ou cor (moldura/título). Sem arte nem cor, cai no visual padrão da raridade.
import { assetUrl } from './api';
import { readableOn } from './labels';
import type { CosmeticLook, Rarity } from './types';

type Asset = CosmeticLook | null | undefined;

/** Cores das raridades (globals.css: --color-common, -rare, -epic, -exclusive e o ouro). */
export const rarityColor: Record<Rarity, string> = {
  COMMON: '#10b981',
  RARE: '#06b6d4',
  EPIC: '#8b5cf6',
  LEGENDARY: '#e6b325',
};
export const gold = { deep: '#a67c1a', mid: '#e6b325', light: '#fff1b8' };

// ---------- Banner ----------

export type BannerLook =
  /** source: require() de um arquivo do app ou a URL da imagem enviada pela moderação. */
  | { kind: 'image'; source: number | { uri: string }; fallback: string }
  /** Trama diagonal sobre a cor (banners padrão das raridades). `goldSweep` = ouro escovado do Exclusivo. */
  | { kind: 'weave'; base: string; line: string; goldSweep?: boolean };

const bannerArt: Record<string, BannerLook> = {
  'welcome-banner': { kind: 'image', source: require('@/assets/cosmetics/welcome-banner.webp'), fallback: '#b2557a' },
  'welcome-banner-arena': { kind: 'image', source: require('@/assets/cosmetics/welcome-banner-arena.webp'), fallback: '#3a2312' },
  'welcome-banner-street': { kind: 'image', source: require('@/assets/cosmetics/welcome-banner-street.webp'), fallback: '#4a3530' },
};

const bannerByRarity: Record<Rarity, BannerLook> = {
  COMMON: { kind: 'weave', base: '#08362a', line: 'rgba(16, 185, 129, 0.22)' },
  RARE: { kind: 'weave', base: '#073a45', line: 'rgba(6, 182, 212, 0.24)' },
  EPIC: { kind: 'weave', base: '#2a1659', line: 'rgba(139, 92, 246, 0.3)' },
  LEGENDARY: { kind: 'weave', base: '#2b1f05', line: 'rgba(255, 241, 184, 0.14)', goldSweep: true },
};

/** Banner equipado; null = nenhum (o perfil mostra a grade da quadra). */
export function bannerLook(item: Asset): BannerLook | null {
  if (!item) return null;
  if (item.image_url) return { kind: 'image', source: { uri: assetUrl(item.image_url)! }, fallback: '#231c3d' };
  return (item.asset_key && bannerArt[item.asset_key]) || bannerByRarity[item.rarity];
}

// ---------- Moldura ----------

/** Molduras desenhadas (frame-* do globals.css); as outras são só um aro de cor. */
export type DrawnFrame = 'ball' | 'parquet' | 'paint' | 'podium' | 'reaper';

export type FrameLook = { kind: 'color'; color: string } | { kind: 'drawn'; frame: DrawnFrame };

const frameArt: Record<string, DrawnFrame> = {
  'welcome-frame': 'ball',
  'welcome-frame-parquet': 'parquet',
  'welcome-frame-paint': 'paint',
  'frame-reaper': 'reaper',
  'league-podium': 'podium',
};

/** Sem moldura equipada: contorno discreto na cor de superfície (NO_FRAME do web). */
export function frameLook(item: Asset, surface: string): FrameLook {
  if (!item) return { kind: 'color', color: surface };
  if (item.color) return { kind: 'color', color: item.color };
  const drawn = item.asset_key ? frameArt[item.asset_key] : undefined;
  return drawn ? { kind: 'drawn', frame: drawn } : { kind: 'color', color: rarityColor[item.rarity] };
}

// ---------- Título ----------

/** Fundo da etiqueta: uma cor ou um degradê da esquerda para a direita. */
export type TitleLook = { colors: string[]; text: string };

const titleArt: Record<string, TitleLook> = {
  'welcome-title': { colors: ['#c6ff3d'], text: '#0a0a0a' },
  'welcome-title-ballhog': { colors: ['#ff7a1a'], text: '#0a0a0a' },
  'welcome-title-sixth': { colors: ['#ff3d7f'], text: '#0a0a0a' },
  // Dupla: as duas cores do arremesso de três.
  'mission-splash-brothers': { colors: ['#22d3ee', '#ffc83d'], text: '#0a0a0a' },
  // Campeão da Liga: ouro da taça.
  'league-champion': { colors: ['#ffc83d', '#fff1b8', '#ffc83d'], text: '#0a0a0a' },
};

const titleByRarity: Record<Rarity, TitleLook> = {
  COMMON: { colors: [rarityColor.COMMON], text: '#0a0a0a' },
  RARE: { colors: [rarityColor.RARE], text: '#0a0a0a' },
  EPIC: { colors: [rarityColor.EPIC], text: '#0a0a0a' },
  LEGENDARY: { colors: [gold.deep, gold.mid, gold.light, gold.mid, gold.deep], text: '#0a0a0a' },
};

export function titleLook(item: Asset): TitleLook {
  if (item?.color) return { colors: [item.color], text: readableOn(item.color) };
  return (item?.asset_key && titleArt[item.asset_key]) || titleByRarity[item?.rarity ?? 'COMMON'];
}
