import { useColorScheme } from 'react-native';

/**
 * Tokens do ClutchCall, copiados de web/src/app/globals.css (direção E). As cores são por papel,
 * não por nome, para o tema claro poder trocá-las. Ao mudar uma cor no web, mude aqui também.
 */
const dark = {
  ink: '#0a0a0a', // contorno, sombra chapada e texto sobre preenchimento vivo
  ground: '#0d0e12',
  fence: '#121319',
  panel: '#17191f',
  surface: '#22252e',
  chalk: '#f6f4ee',
  fg: '#f6f4ee',
  muted: '#c9ccd6',
  subtle: '#9aa0b2',
  brand: '#ff7a1a',
  onBrand: '#0a0a0a',
  fantasy: '#8b5cf6',
  leagues: '#22d3ee',
  live: '#e5283a',
  good: '#c6ff3d',
  link: '#22d3ee',
  danger: '#ff6b6b',
  /** Linha de contorno dos campos e cartões: no escuro é preta sobre fundo quase preto. */
  outline: '#0a0a0a',
  toggleBall: '#ff7a1a',
  toggleFrame: '#e5283a',
  /** Fundo do banner sem prêmio, com a grade (fence) por cima. */
  court: '#231c3d',
  fenceLine: 'rgba(246, 244, 238, 0.06)',
  /** Pontilhado do concreto (utilitário concrete do web): duas grades de pontos desencontradas. */
  dotA: 'rgba(255, 255, 255, 0.035)',
  dotB: 'rgba(255, 255, 255, 0.025)',
  /** Texto claro que não troca com o tema (sobre cores de time, molduras). */
  paper: '#f6f4ee',
  onFantasy: '#0a0a0a',
  onLive: '#0a0a0a',
  boost: '#8b5cf6',
  boostEnd: '#ff7a1a',
  boostBg: '#1c1730',
  boostText: '#c4b5fd',
  hypeFrom: '#ff7a1a',
  hypeTo: '#e5283a',
  bronze: '#d9822b',
};

/** Fixas nos dois temas (globals.css). */
export const fixed = {
  lime: '#c6ff3d',
  cyan: '#22d3ee',
  yellow: '#ffc83d',
  flame: '#ff7a1a',
  pink: '#ff3d7f',
  ink: '#0a0a0a',
  paper: '#f6f4ee',
};

const light: typeof dark = {
  ink: '#1b1530',
  ground: '#f6f4fc',
  fence: '#ede9f9',
  panel: '#ffffff',
  surface: '#e7e2f6',
  chalk: '#ffffff',
  fg: '#1b1530',
  muted: '#4b4566',
  subtle: '#6b6486',
  brand: '#6d3fe0',
  onBrand: '#ffffff',
  fantasy: '#e8620c',
  leagues: '#22d3ee',
  live: '#dc2626',
  good: '#15803d',
  link: '#0e7490',
  danger: '#dc2626',
  outline: '#1b1530',
  toggleBall: '#a855f7',
  toggleFrame: '#4c1d95',
  court: '#ffe3c8',
  fenceLine: 'rgba(27, 21, 48, 0.07)',
  dotA: 'rgba(27, 21, 48, 0.05)',
  dotB: 'rgba(27, 21, 48, 0.035)',
  paper: '#f6f4ee',
  onFantasy: '#1b1530',
  onLive: '#ffffff',
  boost: '#6d3fe0',
  boostEnd: '#a855f7',
  boostBg: '#efe9ff',
  boostText: '#6d3fe0',
  hypeFrom: '#6d3fe0',
  hypeTo: '#a855f7',
  bronze: '#e3924a',
};

export type Palette = typeof dark;
export const palettes = { dark, light };

/** Paleta do tema em uso (lib/theme-preference.tsx decide entre escuro, claro e Auto). */
export function usePalette(): Palette {
  return useColorScheme() === 'light' ? light : dark;
}

export const fonts = {
  display: 'Bungee_400Regular',
  /** Placar e números grandes (font-score do web). */
  score: 'Anton_400Regular',
  sans: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
};

/** Sombra chapada (shadow-hard do web): um bloco deslocado atrás do elemento, sem desfoque. */
export const hardShadow = { sm: 3, md: 5, lg: 8 };
