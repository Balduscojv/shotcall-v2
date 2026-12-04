import { router } from 'expo-router';
import { useId } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { PlayerPhoto } from '@/components/nba';
import { Slab } from '@/components/slab';
import { LiveBadge, PulseDot, SectionTitle } from '@/components/ui';
import { fmoney, fpoints, roleLabel, roleOf } from '@/lib/fantasy';
import { to } from '@/lib/links';
import type { FantasyRound, FantasyTeam } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

import { BoostCard } from './boost-card';
import { Flame } from './flame';

/** Mercado fechado: as parciais do time na rodada, jogador por jogador (TeamLive do web). */
export function TeamLive({ team, round, multiplier }: { team: FantasyTeam; round: FantasyRound; multiplier: number }) {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  const settled = round.status === 'SETTLED';
  const anyLive = team.players.some((p) => p.live);

  return (
    <View style={styles.gap16}>
      <Slab depth="md" radius={22} faceStyle={styles.total}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id={`${id}h`} x1="0" y1="0.4" x2="1" y2="0.6">
              <Stop offset="0" stopColor={c.hypeFrom} />
              <Stop offset="1" stopColor={c.hypeTo} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}h)`} />
        </Svg>
        <Text style={[styles.totalLabel, { color: c.onBrand }]}>{settled ? 'TOTAL DA RODADA' : 'PARCIAL DA RODADA'}</Text>
        <Text style={[styles.totalValue, { color: c.onBrand }]}>{fpoints(team.points)}</Text>
        <Text style={[styles.totalSub, { color: c.onBrand }]}>
          pontos{team.boost.value > 0 ? ` · ${fpoints(team.base_points)} dos jogadores + ${Math.round(team.boost.value * 100)}% de boost` : ''}
        </Text>
      </Slab>

      <View style={styles.gap10}>
        <SectionTitle right={anyLive ? <LiveBadge size="sm" /> : null}>{settled ? 'PONTOS DA RODADA' : 'PARCIAIS'}</SectionTitle>
        <Slab radius={18}>
          {team.players.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => router.push(to.player(p.id))}
              accessibilityRole="button"
              style={[
                styles.row,
                i > 0 && { borderTopWidth: 2, borderColor: c.surface },
                p.cestinha && { backgroundColor: 'rgba(255,200,61,0.1)' },
              ]}>
              <PlayerPhoto id={p.id} name={p.name} team={p.team} size={48} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: c.fg }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                  {p.cestinha ? (
                    <View style={[styles.cest, { borderColor: c.ink }]} accessibilityLabel={`Cestinha: pontua ${multiplier}x`}>
                      <Flame size={9} />
                      <Text style={styles.cestText}>{multiplier}X</Text>
                    </View>
                  ) : null}
                  {p.live ? <PulseDot color={c.live} /> : null}
                </View>
                <Text style={[styles.meta, { color: c.subtle }]} numberOfLines={1}>
                  {p.team?.tricode} · {roleOf(p)} · {roleLabel[roleOf(p)]} · {p.games_played}/{p.games_in_round} jogos
                </Text>
              </View>
              <Text style={[styles.pts, { color: p.cestinha ? fixed.yellow : c.fg }]}>{fpoints(p.points)}</Text>
            </Pressable>
          ))}
        </Slab>
      </View>

      <BoostCard boost={team.boost} basePoints={team.base_points} />

      <View style={styles.stats}>
        <Stat label="PATRIMÔNIO" value={fmoney(team.patrimony)} />
        <Stat label="SALDO" value={fmoney(team.balance)} />
      </View>
      <Text style={[styles.note, { color: c.muted }]}>
        {settled
          ? 'Rodada apurada. Os preços já mudaram para a próxima.'
          : 'O mercado reabre quando a rodada for apurada, depois do último jogo. Seu time segue para a próxima rodada; dá para mexer quando abrir.'}
      </Text>
    </View>
  );
}

export function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  const c = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: c.panel, borderColor: c.surface }]}>
      <Text style={[styles.statLabel, { color: c.subtle }]}>{label}</Text>
      <Text style={[styles.statValue, { color: color ?? c.fg }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gap10: { gap: 10 },
  gap16: { gap: 18 },
  total: { alignItems: 'center', paddingVertical: 22, paddingHorizontal: 16, gap: 2 },
  totalLabel: { fontFamily: fonts.display, fontSize: 14 },
  totalValue: { fontFamily: fonts.score, fontSize: 64, lineHeight: 72 },
  totalSub: { fontFamily: fonts.bold, fontSize: 13, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: fonts.extrabold, fontSize: 15, flexShrink: 1 },
  cest: { flexDirection: 'row', alignItems: 'center', gap: 2, borderWidth: 2, borderRadius: 6, paddingHorizontal: 4, backgroundColor: fixed.yellow },
  cestText: { fontFamily: fonts.display, fontSize: 10, color: '#0a0a0a' },
  meta: { fontFamily: fonts.semibold, fontSize: 12 },
  pts: { fontFamily: fonts.score, fontSize: 28 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, minWidth: 0, borderWidth: 2, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  statLabel: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1 },
  statValue: { fontFamily: fonts.score, fontSize: 20 },
  note: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
});
