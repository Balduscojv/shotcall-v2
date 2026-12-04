import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlayerPhoto, TeamLogo } from '@/components/nba';
import { Slab } from '@/components/slab';
import { EmptyState, ErrorState, Loading, SectionTitle, Stamp } from '@/components/ui';
import { api } from '@/lib/api';
import { fmoney, fpoints, fvariation, roleLabel } from '@/lib/fantasy';
import { onTeamAccent, teamAccent } from '@/lib/games';
import { to } from '@/lib/links';
import type { PlayerDetail } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

/** Rótulos do detalhamento da pontuação (FantasyScorer). */
const breakdownLabel: Record<string, string> = {
  pts: 'Pontos',
  reb: 'Rebotes',
  ast: 'Assistências',
  stl: 'Roubos',
  blk: 'Tocos',
  fg3m_bonus: 'Bônus de 3',
  fg_missed: 'Arremessos errados',
  ft_missed: 'Lances livres errados',
  tov: 'Turnovers',
  pf: 'Faltas',
  tech: 'Técnicas',
  flagrant: 'Flagrantes',
  multi: 'Duplo/triplo-duplo',
  impact: 'Impacto (+/−)',
};

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/New_York' });
const nextFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Jogador (web: /jogadores/[id]): preço, variação, histórico de preço, próximos jogos e pontos por jogo. */
export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = usePalette();
  const q = useQuery({ queryKey: ['player', id], queryFn: () => api<{ data: PlayerDetail }>(`/players/${encodeURIComponent(id)}`).then((r) => r.data) });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const p = q.data;
  const accent = p.team ? teamAccent(p.team) : c.surface;
  const onAccent = p.team ? onTeamAccent(p.team) : c.fg;
  const maxPrice = Math.max(1, ...p.price_history.map((h) => h.price));

  return (
    <>
      <Stack.Screen options={{ title: p.name }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.brand} />}>
        <Slab depth="lg" radius={24} color={accent} faceStyle={styles.hero}>
          <View>
            <PlayerPhoto id={p.id} name={p.name} team={p.team} size={92} />
            {p.team ? (
              <View style={[styles.logo, { borderColor: c.ink }]}>
                <TeamLogo team={p.team} size={24} />
              </View>
            ) : null}
          </View>
          <View style={styles.heroText}>
            <Text style={[styles.team, { color: onAccent }]}>
              {p.team ? `${p.team.city} ${p.team.name}` : 'Sem time'}
              {p.jersey ? ` · #${p.jersey}` : ''}
            </Text>
            <Text style={[styles.name, { color: onAccent }]}>{p.name}</Text>
            <Text style={[styles.team, { color: onAccent }]}>{p.role ? `${roleLabel[p.role]} (${p.role})` : 'Posição indefinida'}</Text>
          </View>
          {!p.active ? (
            <View style={styles.inactive}>
              <Stamp bg={fixed.pink} fg="#ffffff" tilt={3}>
                INATIVO
              </Stamp>
            </View>
          ) : null}
        </Slab>

        <View style={styles.grid}>
          <Stat label={p.round ? `Preço · rodada ${p.round.number}` : 'Preço'} value={p.price === null ? '—' : fmoney(p.price)} />
          <Stat
            label="Variação"
            value={p.variation ? fvariation(p.variation) : '—'}
            color={p.variation && p.variation > 0 ? c.good : p.variation && p.variation < 0 ? c.danger : undefined}
          />
          <Stat label="Mínimo p/ valorizar" value={p.min_to_gain === null ? '—' : `${fpoints(p.min_to_gain)}/jogo`} />
          <Stat label="Média na temporada" value={p.season.average === null ? '—' : fpoints(p.season.average)} />
        </View>
        <Text style={[styles.small, { color: c.subtle }]}>
          {p.season.games} {p.season.games === 1 ? 'jogo pontuado' : 'jogos pontuados'} na temporada
          {p.season.best !== null ? ` · melhor jogo ${fpoints(p.season.best)}` : ''} · {p.games_in_round}{' '}
          {p.games_in_round === 1 ? 'jogo' : 'jogos'} na rodada
        </Text>

        {p.price_history.length > 0 ? (
          <View style={styles.gap10}>
            <SectionTitle>PREÇO POR RODADA</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chart, { backgroundColor: c.panel, borderColor: c.surface }]}>
              {p.price_history.map((h) => (
                <View
                  key={h.round}
                  style={styles.bar}
                  accessible
                  accessibilityLabel={`Rodada ${h.round}: ${fmoney(h.price)}${h.variation ? `, ${fvariation(h.variation)}` : ''}`}>
                  <Text style={[styles.barValue, { color: c.fg }]}>{fmoney(h.price).replace('F$ ', '')}</Text>
                  <View
                    style={{
                      width: 26,
                      height: Math.max(8, (h.price / maxPrice) * 96),
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                      backgroundColor: h.variation > 0 ? fixed.lime : h.variation < 0 ? fixed.pink : fixed.cyan,
                    }}
                  />
                  <Text style={[styles.barLabel, { color: c.subtle }]}>R{h.round}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {p.upcoming.length > 0 ? (
          <View style={styles.gap10}>
            <SectionTitle>PRÓXIMOS JOGOS</SectionTitle>
            <View style={styles.upcoming}>
              {p.upcoming.map((g) => (
                <Pressable
                  key={g.id}
                  onPress={() => router.push(to.game(g.id))}
                  accessibilityRole="button"
                  style={[styles.next, { backgroundColor: c.panel, borderColor: c.surface }]}>
                  <Text style={[styles.nextVs, { color: c.fg }]}>
                    {g.home ? 'vs' : '@'} {g.opponent.tricode}
                  </Text>
                  <Text style={[styles.tiny, { color: c.subtle }]}>{nextFmt.format(new Date(g.start_time))}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.gap10}>
          <SectionTitle>JOGOS NA TEMPORADA</SectionTitle>
          {p.games.length === 0 ? (
            <EmptyState title="NENHUM JOGO PONTUADO AINDA">
              Os pontos aparecem aqui quando ele entrar em quadra. Calouros e jogadores sem jogos começam com o preço de novato.
            </EmptyState>
          ) : (
            <Slab radius={18} faceStyle={{ overflow: 'hidden' }}>
              {p.games.map((g, i) => (
                <GameRow key={g.id} game={g} last={i === p.games.length - 1} />
              ))}
            </Slab>
          )}
        </View>
      </ScrollView>
    </>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  const c = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: c.panel, borderColor: c.surface }]}>
      <Text style={[styles.tiny, { color: c.subtle, fontFamily: fonts.bold }]}>{label}</Text>
      <Text style={[styles.statValue, { color: color ?? c.fg }]} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** Linha do jogo; tocar abre o detalhamento da pontuação (o <details> do web). */
function GameRow({ game: g, last }: { game: PlayerDetail['games'][number]; last: boolean }) {
  const c = usePalette();
  const [open, setOpen] = useState(false);
  const won = g.status === 'FINAL' && g.team_score > g.opponent_score;
  const parts = Object.entries(g.breakdown).filter(([, v]) => v !== 0);

  return (
    <View style={!last && { borderBottomWidth: 2, borderColor: c.surface }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.gameRow}>
        <Text style={[styles.gameDate, { color: c.subtle }]}>{dateFmt.format(new Date(g.start_time))}</Text>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.gameVs, { color: c.fg }]}>
            {g.home ? 'vs' : '@'} {g.opponent.tricode}{' '}
            {g.status === 'FINAL' ? (
              <Text style={{ fontSize: 12, color: won ? c.good : c.danger }}>
                {won ? 'V' : 'D'} {g.team_score}–{g.opponent_score}
              </Text>
            ) : null}
          </Text>
          {g.line ? (
            <Text style={[styles.tiny, { color: c.subtle }]} numberOfLines={1}>
              {g.line.minutes ?? '0'} min · {g.line.pts} pts · {g.line.reb} reb · {g.line.ast} ast
              {g.line.stl + g.line.blk > 0 ? ` · ${g.line.stl} rb · ${g.line.blk} tc` : ''}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.gamePts, { color: c.fg }]}>{fpoints(g.points)}</Text>
        <Text style={{ color: c.subtle, transform: [{ rotate: open ? '180deg' : '0deg' }] }}>▾</Text>
      </Pressable>
      {open ? (
        <View style={[styles.breakdown, { backgroundColor: c.surface }]}>
          {parts.length === 0 ? <Text style={[styles.small, { color: c.subtle }]}>Sem pontuação neste jogo.</Text> : null}
          {parts.map(([k, v]) => (
            <View key={k} style={styles.part}>
              <Text style={[styles.small, { color: c.muted }]}>{breakdownLabel[k] ?? k}</Text>
              <Text style={[styles.small, { fontFamily: fonts.bold, color: v > 0 ? c.good : c.danger }]}>
                {v > 0 ? '+' : ''}
                {fpoints(v)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 18 },
  gap10: { gap: 10 },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 16, padding: 18 },
  logo: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    backgroundColor: '#f6f4ee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { flex: 1, minWidth: 0, gap: 2 },
  team: { fontFamily: fonts.extrabold, fontSize: 13, opacity: 0.85 },
  name: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30 },
  inactive: { position: 'absolute', top: 12, right: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', flexGrow: 1, borderWidth: 2, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, gap: 4 },
  statValue: { fontFamily: fonts.score, fontSize: 24 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  tiny: { fontFamily: fonts.sans, fontSize: 12 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderWidth: 2, borderRadius: 16, paddingHorizontal: 14, paddingTop: 20, paddingBottom: 10 },
  bar: { minWidth: 44, alignItems: 'center', gap: 4 },
  barValue: { fontFamily: fonts.bold, fontSize: 11 },
  barLabel: { fontFamily: fonts.sans, fontSize: 11 },
  upcoming: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  next: { borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  nextVs: { fontFamily: fonts.bold, fontSize: 14 },
  gameRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  gameDate: { width: 44, fontFamily: fonts.bold, fontSize: 12 },
  gameVs: { fontFamily: fonts.bold, fontSize: 15 },
  gamePts: { fontFamily: fonts.score, fontSize: 24 },
  breakdown: { paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  part: { flexDirection: 'row', justifyContent: 'space-between' },
});
