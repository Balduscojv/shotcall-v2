import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MatchupBackdrop } from '@/components/games/game-card';
import { BoxScore, LeadersPanel, Quarters, TeamDuel } from '@/components/games/game-panels';
import { ShotCallPanel } from '@/components/games/shot-call';
import { ShotChart } from '@/components/games/shot-chart';
import { TeamLogo } from '@/components/nba';
import { Slab } from '@/components/slab';
import { ErrorState, LiveBadge, Loading, Stamp } from '@/components/ui';
import { api } from '@/lib/api';
import { hasScore, leader, statusLine, tipoff } from '@/lib/games';
import type { GameDetail, Team } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

/** Dia da NBA (Nova York) do jogo. */
const nbaDay = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso));

/** Tela do jogo (web: /jogos/[id]): placar, palpite, arremessos, duelo, líderes e box score. */
export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = usePalette();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['game', id],
    queryFn: () => api<{ data: GameDetail }>(`/games/${encodeURIComponent(id)}`).then((r) => r.data),
    // Ao vivo: a cada 10 s, como o AutoRefresh do web nesta página.
    refetchInterval: (query) => (query.state.data?.status === 'LIVE' ? 10_000 : false),
  });

  const refresh = useCallback(() => void qc.invalidateQueries({ queryKey: ['game', id] }), [qc, id]);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;

  const game = q.data;
  const day = nbaDay(game.start_time);
  const live = game.status === 'LIVE';
  const scored = hasScore(game);
  const ahead = leader(game);
  const where = [game.arena, game.national_tv].filter(Boolean).join(' · ');

  const teamBlock = (team: Team, side: 'home' | 'away') => {
    const end = side === 'home';
    return (
      <View style={[styles.team, { alignItems: end ? 'flex-end' : 'flex-start' }]}>
        <TeamLogo team={team} size={44} />
        <Text style={styles.tricode}>{team.tricode}</Text>
        <Text style={[styles.city, { textAlign: end ? 'right' : 'left' }]} numberOfLines={2}>
          {team.city} {team.name}
        </Text>
        {scored ? (
          <Text style={[styles.score, { color: ahead === side ? fixed.yellow : '#f6f4ee' }]}>
            {side === 'home' ? game.home_score : game.away_score}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: `${game.away.tricode} @ ${game.home.tricode}` }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.brand} />}>
        <Slab depth="lg" radius={24} faceStyle={styles.board}>
          <MatchupBackdrop away={game.away.primary_color} home={game.home.primary_color} />
          {teamBlock(game.away, 'away')}
          <View style={styles.middle}>
            {live ? <LiveBadge /> : <Stamp bg={c.chalk} fg="#0a0a0a">{statusLine(game, day)}</Stamp>}
            {live ? <Text style={styles.clock}>{statusLine(game, day)}</Text> : null}
            {where ? (
              <Text style={styles.where} numberOfLines={3}>
                {where}
              </Text>
            ) : null}
          </View>
          {teamBlock(game.home, 'home')}
        </Slab>

        {!scored ? (
          <>
            <Text style={[styles.note, { color: c.muted }]}>
              A bola sobe às {tipoff(game, day)} (Brasília). Placar, arremessos e estatísticas aparecem aqui quando o jogo começar.
            </Text>
            <ShotCallPanel game={game} onLock={refresh} />
          </>
        ) : (
          <>
            <ShotCallPanel game={game} onLock={refresh} />
            <ShotChart shots={game.shots} home={game.home} away={game.away} periods={game.periods.map((p) => p.period)} />
            <Quarters game={game} />
            <TeamDuel game={game} />
            <LeadersPanel game={game} />
            <BoxScore team={game.away} sheet={game.teams.away} />
            <BoxScore team={game.home} sheet={game.teams.home} />
          </>
        )}
      </ScrollView>
    </>
  );
}

const ink = { textShadowColor: '#0a0a0a', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0.1 };

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 24 },
  board: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 20, gap: 8 },
  team: { flex: 1, minWidth: 0, gap: 4 },
  tricode: { fontFamily: fonts.display, fontSize: 21, color: '#f6f4ee', ...ink },
  city: { fontFamily: fonts.bold, fontSize: 12, color: 'rgba(246,244,238,0.88)' },
  score: { fontFamily: fonts.score, fontSize: 60, lineHeight: 66, ...ink, textShadowOffset: { width: 3, height: 3 } },
  middle: { alignItems: 'center', gap: 8, maxWidth: 118 },
  clock: { fontFamily: fonts.score, fontSize: 24, color: '#f6f4ee', ...ink },
  where: {
    fontFamily: fonts.bold,
    fontSize: 11,
    textAlign: 'center',
    color: '#f6f4ee',
    backgroundColor: 'rgba(10,10,10,0.55)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  note: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
