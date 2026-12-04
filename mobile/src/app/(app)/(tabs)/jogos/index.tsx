import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GameCard } from '@/components/games/game-card';
import { WeekStrip } from '@/components/games/week-strip';
import { EmptyState, ErrorState, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { longDay } from '@/lib/games';
import type { GamesDay } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Calendário da NBA (web: /jogos). O dia é o da noite americana; os horários aparecem em Brasília. */
export default function GamesScreen() {
  const c = usePalette();
  const [date, setDate] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ['games', date],
    queryFn: () => api<GamesDay>(`/games${date ? `?date=${date}` : ''}`),
    placeholderData: keepPreviousData,
    // Com jogo ao vivo, atualiza a cada 15 s (AutoRefresh do web). Pausa com o app em segundo plano.
    refetchInterval: (query) => (query.state.data?.data.some((g) => g.status === 'LIVE') ? 15_000 : false),
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;

  const { data: games, meta } = q.data;
  const live = games.filter((g) => g.status === 'LIVE');
  const isToday = meta.date === meta.today;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isPlaceholderData} onRefresh={() => void q.refetch()} tintColor={c.brand} />}>
      <View style={styles.head}>
        <Text style={[styles.h1, { color: c.fg }]}>{isToday ? 'JOGOS DE HOJE' : 'JOGOS'}</Text>
        <Text style={[styles.sub, { color: c.muted }]}>
          {capitalize(longDay(meta.date))}
          {games.length > 0 ? ` · ${games.length} ${games.length === 1 ? 'jogo' : 'jogos'}` : ''}
          {live.length > 0 ? ` · ${live.length} ao vivo` : ''}
        </Text>
        <Text style={[styles.note, { color: c.subtle }]}>Horários de Brasília</Text>
      </View>

      <WeekStrip meta={meta} onPick={setDate} />

      {games.length === 0 ? (
        <EmptyState title="SEM JOGOS NESTE DIA">
          {meta.next_date ? 'Use as setas para ir ao próximo dia com jogo.' : 'O calendário ainda não tem jogos depois deste dia.'}
        </EmptyState>
      ) : (
        <View style={[styles.list, q.isPlaceholderData && { opacity: 0.5 }]}>
          {/* Ao vivo primeiro, depois na ordem do calendário. */}
          {[...live, ...games.filter((g) => g.status !== 'LIVE')].map((game) => (
            <GameCard key={game.id} game={game} nbaDay={meta.date} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40, gap: 18 },
  head: { gap: 2 },
  h1: { fontFamily: fonts.display, fontSize: 26 },
  sub: { fontFamily: fonts.semibold, fontSize: 14 },
  note: { fontFamily: fonts.sans, fontSize: 12 },
  list: { gap: 16 },
});
