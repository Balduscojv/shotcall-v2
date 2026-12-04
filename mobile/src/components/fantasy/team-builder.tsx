import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { BrandButton } from '@/components/brand-button';
import { PlayerPhoto, TeamLogo } from '@/components/nba';
import { Slab } from '@/components/slab';
import { SectionTitle } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { fmoney, fpoints, fvariation, roleLabel, roleOf, slots } from '@/lib/fantasy';
import { to } from '@/lib/links';
import type { FantasySlot, FantasyTeam, MarketPlayer, Team } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

import { BoostCard } from './boost-card';
import { Flame, OnFire } from './flame';
import { Stat } from './team-live';

type Draft = Record<FantasySlot, MarketPlayer | null>;
type Sort = 'price' | 'average' | 'games';

const sortLabel: Record<Sort, string> = { price: 'Mais caros', average: 'Maior média', games: 'Mais jogos' };

/** Onde cada vaga fica na meia quadra (fração da largura/altura): pivô perto da cesta, armadores atrás. */
const spots: Record<FantasySlot, { x: number; y: number }> = {
  C: { x: 0.5, y: 0.17 },
  PF: { x: 0.2, y: 0.44 },
  SF: { x: 0.8, y: 0.44 },
  PG: { x: 0.29, y: 0.76 },
  SG: { x: 0.71, y: 0.76 },
};

const CIRCLE = 60;
const SPOT_W = 112;

function initialDraft(team: FantasyTeam | null, market: MarketPlayer[]): Draft {
  const byId = new Map(market.map((p) => [p.id, p]));
  const draft = { PG: null, SG: null, SF: null, PF: null, C: null } as Draft;
  team?.players.forEach((p) => {
    // Time de antes da regra de uma vaga por posição: encaixa pela posição do jogador.
    const s = slots.includes(p.slot) ? p.slot : roleOf(p);
    if (!draft[s]) draft[s] = byId.get(p.id) ?? null;
  });
  return draft;
}

/**
 * Montar o time com o mercado aberto (TeamBuilder do web): a quadra com as 5 vagas e o mercado
 * embaixo. Tocar numa vaga filtra o mercado pela posição; o foguinho escolhe o cestinha.
 */
export function TeamBuilder({
  team,
  market,
  teams,
  startingBalance,
}: {
  team: FantasyTeam | null;
  market: MarketPlayer[];
  teams: Team[];
  startingBalance: number;
}) {
  const c = usePalette();
  const qc = useQueryClient();
  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(team, market));
  const [cestinha, setCestinha] = useState<number | null>(team?.cestinha_id ?? null);
  const [slot, setSlot] = useState<FantasySlot>(() => slots.find((s) => !initialDraft(team, market)[s]) ?? 'PG');
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<number | 'all'>('all');
  const [sort, setSort] = useState<Sort>('price');
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [courtW, setCourtW] = useState(0);

  const patrimony = team?.patrimony ?? startingBalance;
  const picked = slots.map((s) => draft[s]).filter((p): p is MarketPlayer => !!p);
  const cost = picked.reduce((sum, p) => sum + p.price, 0);
  const balance = Math.round((patrimony - cost) * 100) / 100;
  const complete = picked.length === 5 && cestinha !== null && picked.some((p) => p.id === cestinha);
  const original = team ? [...team.players.map((p) => p.id)].sort().join() + `|${team.cestinha_id}` : '';
  const dirty = [...picked.map((p) => p.id)].sort().join() + `|${cestinha}` !== original;

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    const rows = market.filter(
      (p) => roleOf(p) === slot && (teamFilter === 'all' || p.team_id === teamFilter) && (!q || p.name.toLocaleLowerCase('pt-BR').includes(q)),
    );
    const key: Record<Sort, (p: MarketPlayer) => number> = {
      price: (p) => p.price,
      average: (p) => p.average ?? -1,
      games: (p) => p.games_in_round * 100 + (p.average ?? 0),
    };
    return rows.sort((a, b) => key[sort](b) - key[sort](a)).slice(0, 60);
  }, [market, slot, teamFilter, query, sort]);

  function choose(p: MarketPlayer) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = { ...draft, [slot]: p };
    setDraft(next);
    setSaved(false);
    setErrors([]);
    if (draft[slot]?.id === cestinha) setCestinha(null);
    const empty = slots.find((s) => !next[s]);
    if (empty) setSlot(empty);
  }

  function remove(s: FantasySlot) {
    if (draft[s]?.id === cestinha) setCestinha(null);
    setDraft({ ...draft, [s]: null });
    setSlot(s);
    setSaved(false);
  }

  async function save() {
    setPending(true);
    setErrors([]);
    try {
      await api('/fantasy/team', { method: 'PUT', body: { players: slots.map((s) => draft[s]?.id), cestinha_id: cestinha } });
      setSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void qc.invalidateQueries({ queryKey: ['fantasy'] });
    } catch (e) {
      setErrors(e instanceof ApiError ? (Object.values(e.errors).flat().length ? Object.values(e.errors).flat() : [e.message]) : ['Não deu certo.']);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setPending(false);
    }
  }

  const owned = new Set(picked.map((p) => p.id));
  const courtH = courtW * (400 / 354);

  return (
    <View style={styles.gap18}>
      <View style={styles.stats}>
        <Stat label="SALDO" value={fmoney(balance)} color={balance < 0 ? c.danger : undefined} />
        <Stat label="CUSTO" value={fmoney(cost)} />
        <Stat label="PATRIMÔNIO" value={fmoney(patrimony)} />
      </View>

      <Slab color="#1F3A5F" radius={24}>
        <View style={{ aspectRatio: 354 / 400 }} onLayout={(e) => setCourtW(e.nativeEvent.layout.width)}>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 354 400">
            <G fill="none" stroke="#f6f4ee" strokeOpacity={0.45} strokeWidth={2.5}>
              <Rect x="117" y="0" width="120" height="150" />
              <Circle cx="177" cy="150" r="46" />
              <Path d="M22 0v40a155 155 0 0 0 310 0V0" />
              <Path d="M120 400a57 57 0 0 1 114 0" />
            </G>
            <Circle cx="177" cy="32" r="12" fill="none" stroke={fixed.flame} strokeWidth={4} />
            <Rect x="152" y="14" width="50" height="4" fill="#f6f4ee" />
          </Svg>

          {courtW > 0
            ? slots.map((s) => {
                const p = draft[s];
                const t = p ? teamById.get(p.team_id) : null;
                const isC = !!p && p.id === cestinha;
                const active = slot === s;
                return (
                  <View
                    key={s}
                    style={[styles.spot, { left: spots[s].x * courtW - SPOT_W / 2, top: spots[s].y * courtH - CIRCLE / 2 - 4 }]}>
                    <Pressable
                      onPress={() => setSlot(s)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={p ? `${roleLabel[s]}: ${p.name}. Trocar` : `Escalar ${roleLabel[s].toLowerCase()} (${s})`}
                      style={[styles.circleOuter, active && { borderColor: fixed.lime }]}>
                      {isC ? <OnFire r={CIRCLE / 2} /> : null}
                      {p ? (
                        <View style={[styles.circle, { borderColor: c.ink }]}>
                          <PlayerPhoto id={p.id} name={p.name} team={t} size={CIRCLE - 6} border={false} />
                        </View>
                      ) : (
                        <View style={[styles.circle, styles.empty]}>
                          <Text style={styles.plus}>+</Text>
                        </View>
                      )}
                      {p && t ? (
                        <View style={[styles.logoBadge, { borderColor: c.ink }]}>
                          <TeamLogo team={t} size={16} />
                        </View>
                      ) : null}
                    </Pressable>
                    <Text
                      style={[styles.spotLabel, isC ? { backgroundColor: fixed.yellow, color: '#0a0a0a' } : { backgroundColor: '#0a0a0a', color: '#f6f4ee' }]}
                      numberOfLines={1}>
                      {p ? `${p.name.split(' ').slice(-1)[0]} · ${s}` : `${roleLabel[s]} · ${s}`}
                    </Text>
                    {p ? (
                      <View style={styles.spotActions}>
                        <Text style={styles.spotPrice}>{fmoney(p.price)}</Text>
                        <Pressable
                          onPress={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            setCestinha(p.id);
                            setSaved(false);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isC }}
                          accessibilityLabel={`Fazer ${p.name} cestinha (pontuação em dobro)`}
                          hitSlop={6}
                          style={[styles.mini, { backgroundColor: isC ? fixed.yellow : 'rgba(10,10,10,0.7)' }]}>
                          <Flame lit={isC} size={11} />
                        </Pressable>
                        <Pressable
                          onPress={() => remove(s)}
                          accessibilityRole="button"
                          accessibilityLabel={`Tirar ${p.name} do time`}
                          hitSlop={6}
                          style={[styles.mini, { backgroundColor: 'rgba(10,10,10,0.7)' }]}>
                          <Text style={{ fontFamily: fonts.extrabold, color: '#ff6b6b', fontSize: 13 }}>×</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })
            : null}
        </View>
      </Slab>

      <View style={styles.gap8}>
        <BrandButton
          label={pending ? 'Salvando…' : team ? 'Salvar alterações' : 'Salvar time'}
          variant="hype"
          onPress={save}
          loading={pending}
          disabled={!complete || !dirty}
        />
        <View accessibilityLiveRegion="polite">
          {errors.length ? (
            errors.map((e) => (
              <Text key={e} style={[styles.status, { color: c.danger, fontFamily: fonts.bold }]}>
                {e}
              </Text>
            ))
          ) : (
            <Text style={[styles.status, { color: saved ? c.good : c.subtle, fontFamily: saved ? fonts.bold : fonts.sans }]}>
              {saved
                ? 'Time salvo. Dá para mexer até o mercado fechar.'
                : !complete
                  ? picked.length < 5
                    ? `Faltam ${5 - picked.length} jogador(es).`
                    : 'Escolha o cestinha: toque no foguinho de um dos jogadores.'
                  : dirty
                    ? 'Alterações não salvas.'
                    : 'Time salvo. O cestinha pontua em dobro.'}
            </Text>
          )}
        </View>
      </View>

      <BoostCard boost={team?.boost ?? null} />

      <View style={styles.gap10}>
        <SectionTitle>MERCADO</SectionTitle>
        <View style={styles.positions}>
          {slots.map((r) => {
            const active = slot === r;
            const filled = !!draft[r];
            return (
              <Pressable
                key={r}
                onPress={() => setSlot(r)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${roleLabel[r]} (${r})${filled ? `: ${draft[r]!.name}` : ': vaga vazia'}`}
                style={[styles.pos, active ? { backgroundColor: c.chalk, borderColor: c.ink } : { backgroundColor: c.panel, borderColor: c.surface }]}>
                <Text style={{ fontFamily: fonts.display, fontSize: 15, color: active ? '#0a0a0a' : c.fg }}>{r}</Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: 9, textAlign: 'center', color: active ? 'rgba(10,10,10,0.7)' : c.muted }}>
                  {roleLabel[r]}
                </Text>
                {filled ? (
                  <View style={[styles.tick, { borderColor: c.ink, backgroundColor: active ? '#0a0a0a' : fixed.lime }]}>
                    <Text style={{ fontSize: 8, fontWeight: '900', color: active ? '#f6f4ee' : '#0a0a0a' }}>✓</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar jogador"
          placeholderTextColor={c.subtle}
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.search, { color: c.fg, backgroundColor: c.ground, borderColor: c.surface }]}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          <FilterChip label="Todos os times" active={teamFilter === 'all'} onPress={() => setTeamFilter('all')} />
          {teams.map((t) => (
            <FilterChip key={t.id} label={t.tricode} active={teamFilter === t.id} onPress={() => setTeamFilter(t.id)} />
          ))}
        </ScrollView>
        <View style={styles.chips}>
          {(Object.keys(sortLabel) as Sort[]).map((s) => (
            <FilterChip key={s} label={sortLabel[s]} active={sort === s} onPress={() => setSort(s)} />
          ))}
        </View>

        <Text style={[styles.status, { color: c.subtle, textAlign: 'left' }]}>
          Escalando: <Text style={{ fontFamily: fonts.extrabold, color: c.fg }}>{roleLabel[slot]} ({slot})</Text>
          {draft[slot] ? ` (no lugar de ${draft[slot]!.name})` : ''}
        </Text>

        <View style={[styles.market, { backgroundColor: c.panel, borderColor: c.surface }]}>
          {list.length === 0 ? <Text style={[styles.status, { color: c.subtle, padding: 16 }]}>Ninguém encontrado.</Text> : null}
          {list.map((p, i) => {
            const t = teamById.get(p.team_id);
            const mine = owned.has(p.id);
            const afford = p.price - (draft[slot]?.price ?? 0) <= balance;
            return (
              <View key={p.id} style={[styles.mRow, i > 0 && { borderTopWidth: 2, borderColor: c.surface }]}>
                <Pressable onPress={() => router.push(to.player(p.id))} style={styles.mWho} accessibilityRole="link">
                  <PlayerPhoto id={p.id} name={p.name} team={t} size={44} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.mName, { color: c.fg }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={[styles.mMeta, { color: c.subtle }]} numberOfLines={2}>
                      {t?.tricode} · {roleOf(p)} · média {p.average === null ? '—' : fpoints(p.average)} · {p.games_in_round}{' '}
                      {p.games_in_round === 1 ? 'jogo' : 'jogos'}
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.mRight}>
                  <Text style={[styles.mPrice, { color: c.fg }]}>{fmoney(p.price)}</Text>
                  {p.variation !== 0 ? (
                    <Text style={{ fontFamily: fonts.extrabold, fontSize: 11, color: p.variation > 0 ? c.good : c.danger }}>{fvariation(p.variation)}</Text>
                  ) : null}
                  <Pressable
                    disabled={mine}
                    onPress={() => choose(p)}
                    accessibilityRole="button"
                    accessibilityLabel={mine ? `${p.name} já está no time` : `Escalar ${p.name} por ${fmoney(p.price)}`}
                    style={[
                      styles.pick,
                      mine
                        ? { backgroundColor: c.surface }
                        : afford
                          ? { backgroundColor: fixed.lime, borderWidth: 2, borderColor: c.ink }
                          : { borderWidth: 2, borderColor: c.surface },
                    ]}>
                    <Text style={{ fontFamily: fonts.extrabold, fontSize: 12, color: mine ? c.subtle : afford ? '#0a0a0a' : c.subtle }}>
                      {mine ? 'No time' : afford ? 'Escalar' : 'Sem saldo'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? { backgroundColor: c.chalk, borderColor: c.ink } : { backgroundColor: c.surface, borderColor: c.surface }]}>
      <Text style={{ fontFamily: fonts.extrabold, fontSize: 12, color: active ? '#0a0a0a' : c.fg }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap8: { gap: 8 },
  gap10: { gap: 10 },
  gap18: { gap: 18 },
  stats: { flexDirection: 'row', gap: 8 },
  spot: { position: 'absolute', width: SPOT_W, alignItems: 'center', gap: 3 },
  circleOuter: { width: CIRCLE + 6, height: CIRCLE + 6, borderRadius: (CIRCLE + 6) / 2, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  circle: { width: CIRCLE - 4, height: CIRCLE - 4, borderRadius: CIRCLE / 2, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  empty: { borderStyle: 'dashed', borderColor: 'rgba(246,244,238,0.6)', backgroundColor: 'rgba(10,10,10,0.4)' },
  plus: { fontFamily: fonts.display, fontSize: 18, color: 'rgba(246,244,238,0.8)' },
  logoBadge: { position: 'absolute', right: -2, bottom: 0, width: 24, height: 24, borderRadius: 12, borderWidth: 2, backgroundColor: '#f6f4ee', alignItems: 'center', justifyContent: 'center' },
  spotLabel: { maxWidth: SPOT_W, fontFamily: fonts.extrabold, fontSize: 11, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  spotActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  spotPrice: { fontFamily: fonts.bold, fontSize: 11, color: '#c9ccd6' },
  mini: { width: 26, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  status: { fontFamily: fonts.sans, fontSize: 14, textAlign: 'center' },
  positions: { flexDirection: 'row', gap: 6 },
  pos: { flex: 1, borderWidth: 2, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 2, alignItems: 'center', gap: 2 },
  tick: { position: 'absolute', top: -6, right: -6, width: 16, height: 16, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  search: { height: 44, borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, fontFamily: fonts.semibold, fontSize: 15 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { height: 34, borderWidth: 2, borderRadius: 999, paddingHorizontal: 12, justifyContent: 'center' },
  market: { borderWidth: 2, borderRadius: 18, overflow: 'hidden' },
  mRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  mWho: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mName: { fontFamily: fonts.extrabold, fontSize: 15 },
  mMeta: { fontFamily: fonts.semibold, fontSize: 12 },
  mRight: { alignItems: 'flex-end', gap: 4 },
  mPrice: { fontFamily: fonts.score, fontSize: 18 },
  pick: { width: 80, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
