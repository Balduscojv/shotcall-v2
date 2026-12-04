import { useId } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Stop, Text as SvgText } from 'react-native-svg';

import { competitionLabel, crestInitials, crestInk, darken } from '@/lib/labels';
import type { LeagueTrophy } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Até quantos troféus aparecem antes do "e mais N". */
const SHOWN = 6;

const medal = {
  1: { label: 'Campeão', ring: '#FFC83D', cup: '#FFC83D' },
  2: { label: '2º lugar', ring: '#C9D1DC', cup: '#C9D1DC' },
  3: { label: '3º lugar', ring: '#D9822B', cup: '#D9822B' },
} as const;

/** Escudo da liga (LeagueCrest do web): cor da liga em degradê com as iniciais. */
export function LeagueCrest({ name, color, width = 44, height = 48 }: { name: string; color: string; width?: number; height?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={darken(color, 0.55)} />
        </LinearGradient>
      </Defs>
      <Polygon points="50,0 100,14 100,62 50,100 0,62 0,14" fill={`url(#${id}c)`} />
      <SvgText x="50" y="58" fontSize="34" fontFamily={fonts.display} fill={crestInk(color)} textAnchor="middle">
        {crestInitials(name)}
      </SvgText>
    </Svg>
  );
}

/** Vitrine de troféus do perfil (TrophyShelf do web): pódios de liga, campeões primeiro. */
export function TrophyShelf({ trophies }: { trophies: LeagueTrophy[] }) {
  const c = usePalette();
  const titles = trophies.filter((t) => t.rank === 1).length;

  return (
    <View style={styles.section}>
      <Text style={[styles.h2, { color: c.fg }]} accessibilityRole="header">
        TROFÉUS{' '}
        <Text style={{ color: c.subtle }}>
          {titles > 0 ? `${titles} ${titles === 1 ? 'título' : 'títulos'} · ` : ''}
          {trophies.length} {trophies.length === 1 ? 'pódio' : 'pódios'}
        </Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {trophies.slice(0, SHOWN).map((t, i) => {
          const m = medal[t.rank as 1 | 2 | 3] ?? medal[3];
          return (
            <View
              key={`${t.league_name}-${t.competition}-${t.season}-${i}`}
              style={[styles.card, { borderColor: m.ring, backgroundColor: c.panel }]}
              accessible
              accessibilityLabel={`${m.label}: ${t.league_name}, ${competitionLabel[t.competition]}, ${t.season}`}>
              <View>
                <LeagueCrest name={t.league_name} color={t.league_color} />
                <View style={[styles.cup, { backgroundColor: m.cup, borderColor: c.ink }]}>
                  <Text style={[styles.cupText, { color: '#0a0a0a' }]}>{t.rank}</Text>
                </View>
              </View>
              <View style={styles.cardText}>
                <Text style={[styles.medal, { color: m.ring }]}>{m.label.toUpperCase()}</Text>
                <Text style={[styles.league, { color: c.fg }]} numberOfLines={1}>
                  {t.league_name}
                </Text>
                <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
                  {competitionLabel[t.competition]} · {t.season} · {t.members_count} membros
                </Text>
              </View>
            </View>
          );
        })}
        {trophies.length > SHOWN ? (
          <Text style={[styles.more, { color: c.muted }]}>e mais {trophies.length - SHOWN}</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  h2: { fontFamily: fonts.display, fontSize: 18, paddingHorizontal: 20 },
  row: { gap: 12, paddingHorizontal: 20, paddingBottom: 4 },
  card: { width: 250, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderRadius: 18, padding: 12 },
  cup: {
    position: 'absolute',
    right: -8,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cupText: { fontFamily: fonts.score, fontSize: 12 },
  cardText: { flex: 1, minWidth: 0 },
  medal: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 0.6 },
  league: { fontFamily: fonts.extrabold, fontSize: 15 },
  meta: { fontFamily: fonts.sans, fontSize: 12 },
  more: { alignSelf: 'center', fontFamily: fonts.bold, fontSize: 14, paddingHorizontal: 8 },
});
