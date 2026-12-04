import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { TeamLogo } from '@/components/nba';
import { LiveBadge } from '@/components/ui';
import { hasScore, leader, statusLine } from '@/lib/games';
import { to } from '@/lib/links';
import type { Game } from '@/lib/types';
import { fonts, hardShadow, usePalette } from '@/theme';

/** Fundo do card: as cores dos dois times cortadas na diagonal, visitante à esquerda. */
export function MatchupBackdrop({ away, home }: { away: string; home: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <Polygon points="0,0 62,0 38,100 0,100" fill={away} />
      <Polygon points="62,0 100,0 100,100 38,100" fill={home} />
      {/* Escurece um pouco: algumas cores de time são claras demais para texto claro. */}
      <Polygon points="0,0 100,0 100,100 0,100" fill="#0a0a0a" fillOpacity={0.3} />
    </Svg>
  );
}

/** Situação do meu palpite no rodapé do card. */
function ShotCallTag({ game }: { game: Game }) {
  const c = usePalette();
  const call = game.my_shot_call;
  if (call?.status === 'SETTLED') {
    return <Text style={[styles.tag, { backgroundColor: '#c6ff3d', color: '#0a0a0a' }]}>{`${call.correct}/3 · ${call.points} pts`}</Text>;
  }
  if (call) {
    return (
      <Text style={[styles.tag, { backgroundColor: '#22d3ee', color: '#0a0a0a' }]}>
        {game.status === 'SCHEDULED' ? 'Palpite cravado' : 'Palpite travado'}
      </Text>
    );
  }
  if (game.status === 'SCHEDULED') {
    return <Text style={[styles.tag, { borderWidth: 2, borderColor: '#c6ff3d', color: c.good }]}>Palpitar →</Text>;
  }
  return <Text style={[styles.more, { color: c.link }]}>{game.status === 'LIVE' ? 'Acompanhar →' : 'Ver jogo →'}</Text>;
}

/** Card do calendário (GameCard do web): faixa com as cores dos times, placar (ou horário) e onde passa. */
export function GameCard({ game, nbaDay }: { game: Game; nbaDay: string }) {
  const c = usePalette();
  const live = game.status === 'LIVE';
  const ahead = leader(game);
  const scored = hasScore(game);
  const depth = live ? hardShadow.lg : hardShadow.md;

  const side = (which: 'away' | 'home') => {
    const team = game[which];
    const score = which === 'home' ? game.home_score : game.away_score;
    const end = which === 'home';
    return (
      <View style={[styles.side, { alignItems: end ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.teamRow, end && { flexDirection: 'row-reverse' }]}>
          <TeamLogo team={team} size={32} />
          <Text style={styles.tricode}>{team.tricode}</Text>
        </View>
        <Text style={styles.teamName} numberOfLines={1}>
          {team.name}
        </Text>
        {scored ? <Text style={[styles.score, { color: ahead === which ? '#ffc83d' : '#f6f4ee' }]}>{score}</Text> : null}
      </View>
    );
  };

  const where = [game.arena, game.national_tv].filter(Boolean).join(' · ');
  const label = `${game.away.city} ${game.away.name} ${scored ? game.away_score : ''} x ${scored ? game.home_score : ''} ${game.home.city} ${game.home.name}, ${statusLine(game, nbaDay)}`;

  return (
    <Pressable
      onPress={() => router.push(to.game(game.id))}
      accessibilityRole="button"
      accessibilityLabel={label.replace(/\s+/g, ' ')}
      style={{ marginRight: depth, marginBottom: depth }}>
      {({ pressed }) => (
        <>
          <View style={[styles.shadow, { top: depth, left: depth, right: -depth, bottom: -depth, backgroundColor: c.ink }]} />
          <View
            style={[
              styles.card,
              { borderColor: c.ink, backgroundColor: c.panel },
              pressed && { transform: [{ translateX: depth / 2 }, { translateY: depth / 2 }] },
            ]}>
            <View style={styles.band}>
              <MatchupBackdrop away={game.away.primary_color} home={game.home.primary_color} />
              {side('away')}
              <View style={styles.middle}>
                {live ? (
                  <LiveBadge size="sm" />
                ) : game.status !== 'SCHEDULED' ? (
                  <Text style={styles.final}>{statusLine(game, nbaDay)}</Text>
                ) : null}
                <Text style={styles.clock}>{live || game.status === 'SCHEDULED' ? statusLine(game, nbaDay) : '×'}</Text>
              </View>
              {side('home')}
            </View>
            <View style={styles.foot}>
              <Text style={[styles.where, { color: c.muted }]} numberOfLines={1}>
                {where || 'Local a confirmar'}
              </Text>
              <ShotCallTag game={game} />
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

const ink = { textShadowColor: '#0a0a0a', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0.1 };

const styles = StyleSheet.create({
  shadow: { position: 'absolute', borderRadius: 18 },
  card: { borderWidth: 3, borderRadius: 18, overflow: 'hidden' },
  band: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14, gap: 8 },
  side: { flex: 1, minWidth: 0, gap: 2 },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tricode: { fontFamily: fonts.display, fontSize: 19, color: '#f6f4ee', ...ink },
  teamName: { fontFamily: fonts.bold, fontSize: 12, color: 'rgba(246,244,238,0.88)' },
  score: { fontFamily: fonts.score, fontSize: 44, lineHeight: 50, ...ink, textShadowOffset: { width: 3, height: 3 } },
  middle: { alignItems: 'center', gap: 6 },
  final: {
    fontFamily: fonts.extrabold,
    fontSize: 11,
    color: '#f6f4ee',
    backgroundColor: 'rgba(10,10,10,0.6)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  clock: { fontFamily: fonts.score, fontSize: 19, color: '#f6f4ee', ...ink },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 14, paddingVertical: 9 },
  where: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
  tag: { fontFamily: fonts.extrabold, fontSize: 11, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  more: { fontFamily: fonts.extrabold, fontSize: 12 },
});
