import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LockCountdown } from '@/components/games/lock-countdown';
import { TeamBuilder } from '@/components/fantasy/team-builder';
import { TeamLive } from '@/components/fantasy/team-live';
import { Slab } from '@/components/slab';
import { EmptyState, ErrorState, Loading, Stamp } from '@/components/ui';
import { api } from '@/lib/api';
import { roundSpan } from '@/lib/fantasy';
import type { FantasyTeamResponse, MarketResponse } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

const statusBadge: Record<string, [string, string | null]> = {
  OPEN: ['MERCADO ABERTO', fixed.lime],
  LOCKED: ['MERCADO FECHADO', null],
  SETTLING: ['APURANDO', fixed.yellow],
  SETTLED: ['RODADA APURADA', fixed.cyan],
  UPCOMING: ['EM BREVE', null],
};

/** Fantasy (web: /time): com o mercado aberto, montar o time; fechado, as parciais da rodada. */
export default function TeamScreen() {
  const c = usePalette();
  const qc = useQueryClient();

  const team = useQuery({
    queryKey: ['fantasy', 'team'],
    queryFn: () => api<FantasyTeamResponse>('/fantasy/team').then((r) => r.data),
    // Jogador jogando agora: parciais a cada 30 s.
    refetchInterval: (query) => {
      const d = query.state.data;
      const live = (d?.round.status !== 'OPEN' && !!d?.team?.players.some((p) => p.live)) || !!d?.previous?.team?.players.some((p) => p.live);
      return live ? 30_000 : false;
    },
  });
  const open = team.data?.round.status === 'OPEN';
  const market = useQuery({
    queryKey: ['fantasy', 'market'],
    queryFn: () => api<MarketResponse>('/fantasy/market'),
    enabled: open,
  });

  if (team.isPending || (open && market.isPending)) return <Loading label="AQUECENDO" />;
  if (team.isError) return <ErrorState error={team.error} onRetry={() => void team.refetch()} />;
  if (market.isError) return <ErrorState error={market.error} onRetry={() => void market.refetch()} />;

  const data = team.data;
  const { round, previous } = data;
  const [badge, badgeColor] = statusBadge[round.status] ?? statusBadge.UPCOMING;
  const refresh = () => void qc.invalidateQueries({ queryKey: ['fantasy'] });

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={team.isRefetching} onRefresh={refresh} tintColor={c.brand} />}>
      {previous ? (
        <View style={styles.gap14}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.h2, { color: c.fg }]}>RODADA {previous.round.number} EM ANDAMENTO</Text>
              <Text style={[styles.sub, { color: c.muted }]}>{roundSpan(previous.round.starts_at, previous.round.ends_at)}</Text>
            </View>
            <Stamp bg={c.chalk} fg="#0a0a0a" tilt={3}>
              PARCIAIS
            </Stamp>
          </View>
          {previous.team ? (
            <TeamLive team={previous.team} round={previous.round} multiplier={data.cestinha_multiplier} />
          ) : (
            <Text style={[styles.sub, { color: c.muted }]}>Você não escalou time na rodada {previous.round.number}.</Text>
          )}
        </View>
      ) : null}

      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: c.fg }]}>MEU TIME</Text>
          <Text style={[styles.sub, { color: c.muted }]}>
            Rodada {round.number} · {roundSpan(round.starts_at, round.ends_at)}
          </Text>
        </View>
        <Stamp bg={badgeColor ?? c.surface} fg={badgeColor ? '#0a0a0a' : c.fg} tilt={3}>
          {badge}
        </Stamp>
      </View>

      {open && round.lock_at ? (
        <Slab color="#1F3A5F" radius={18} faceStyle={styles.lock}>
          <LockCountdown lockAt={round.lock_at} label="MERCADO FECHA EM" onZero={refresh} />
        </Slab>
      ) : null}

      {open && round.provisional_prices ? (
        <Slab color={fixed.yellow} depth="sm" radius={18} faceStyle={styles.warn}>
          <Text style={styles.warnText}>
            Preços provisórios: a rodada {previous?.round.number ?? round.number - 1} ainda está rolando. Quando ela for apurada, os preços e o seu
            patrimônio são atualizados. Se o time passar do orçamento, ele continua salvo e você recebe um aviso para ajustar.
          </Text>
        </Slab>
      ) : null}

      {open && market.data ? (
        <TeamBuilder team={data.team} market={market.data.data} teams={market.data.meta.teams} startingBalance={data.patrimony} />
      ) : data.team ? (
        <TeamLive team={data.team} round={round} multiplier={data.cestinha_multiplier} />
      ) : (
        <EmptyState title="VOCÊ NÃO ESCALOU TIME NESTA RODADA">
          O mercado reabre quando esta rodada for apurada, depois do último jogo. Volte para montar seu time: 2 armadores, 2 alas, 1 pivô e o cestinha,
          que pontua em dobro.
        </EmptyState>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 20 },
  gap14: { gap: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  h1: { fontFamily: fonts.display, fontSize: 26 },
  h2: { fontFamily: fonts.display, fontSize: 20 },
  sub: { fontFamily: fonts.semibold, fontSize: 14 },
  lock: { paddingVertical: 12, alignItems: 'center' },
  warn: { paddingHorizontal: 14, paddingVertical: 12 },
  warnText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: '#0a0a0a' },
});
