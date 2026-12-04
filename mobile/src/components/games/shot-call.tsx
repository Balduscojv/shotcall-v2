// Painel "Seu palpite" da tela do jogo (ShotCallPanel e ShotCallForm do web).
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useId, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { BrandButton } from '@/components/brand-button';
import { Slab } from '@/components/slab';
import { Stamp } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { bandLabel, bands, formatAverage, marketLabel, marketPoints, nextTier } from '@/lib/fantasy';
import { teamAccent } from '@/lib/games';
import { tierLabel } from '@/lib/labels';
import type { GameDetail, GameShotCall, MarginBand, MvpCandidate, ShotCallMarket, Team } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

import { MatchupBackdrop } from './game-card';
import { LockCountdown } from './lock-countdown';

function Check({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M3 8.5 6.5 12 13 4" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Barra de progresso com degradê. */
export function GradientBar({ value, from, to }: { value: number; from: string; to: string }) {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  return (
    <View style={[styles.track, { backgroundColor: c.surface }]}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', borderRadius: 999, overflow: 'hidden' }}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={`${id}bar`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id}bar)`} />
        </Svg>
      </View>
    </View>
  );
}

/** Taxa do modo jogo: quanto falta para contar ou para o próximo nível. */
function Accuracy({ accuracy }: { accuracy: GameShotCall['accuracy'] }) {
  const c = usePalette();
  const { rate, counted, tier } = accuracy;
  const next = rate === null ? null : nextTier(rate);
  const text =
    rate === null
      ? counted < 10
        ? `Faltam ${10 - counted} ${10 - counted === 1 ? 'jogo apurado' : 'jogos apurados'} para sua taxa contar`
        : 'Sem taxa ainda'
      : `${Math.round(rate * 100)}%${tier ? ` · ${tierLabel[tier]}` : ''}${next ? ` · faltam ${next.gap} p.p. para ${tierLabel[next.tier]}` : ''}`;
  const width = rate === null ? Math.min(counted, 10) / 10 : rate;

  return (
    <View style={[styles.acc, { backgroundColor: c.panel, borderColor: c.surface }]}>
      <Text style={[styles.small, { color: c.muted }]}>Sua taxa (últimos 20)</Text>
      <Text style={[styles.accText, { color: c.fg }]}>{text}</Text>
      <GradientBar value={width} from={c.muted} to={fixed.yellow} />
    </View>
  );
}

/** Depois que a bola sobe: o que eu cravei em cada mercado e se está dando certo (ou deu). */
function Locked({ game }: { game: GameDetail }) {
  const c = usePalette();
  const { mine, margin, mvp_leader } = game.shot_call;
  const final = game.status === 'FINAL';

  if (!mine) {
    return (
      <Text style={[styles.body, { color: c.muted }]}>
        {final ? 'Você não palpitou neste jogo.' : 'Você não palpitou neste jogo, e ele já começou.'}
      </Text>
    );
  }

  const winner = mine.winner_team_id === game.home.id ? game.home : game.away;
  const rows: { market: ShotCallMarket; pick: string; now: string | null }[] = [
    { market: 'winner', pick: winner.tricode, now: null },
    { market: 'margin', pick: `por ${bandLabel[mine.margin_band]}`, now: margin ? `${final ? 'final' : 'agora'}: ${bandLabel[margin]}` : null },
    { market: 'mvp', pick: mine.mvp?.name ?? '—', now: mvp_leader ? `${final ? 'MVP' : 'lidera'}: ${mvp_leader.name}` : null },
  ];

  return (
    <View style={styles.gap12}>
      {rows.map(({ market, pick, now }) => {
        const hit = mine.markets?.[market];
        return (
          <View key={market} style={styles.lockedRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.body, { color: c.muted }]}>
                {marketLabel[market]} <Text style={{ fontSize: 11, color: c.subtle }}>+{marketPoints[market]}</Text>
              </Text>
              {now ? (
                <Text style={[styles.small, { color: c.subtle }]} numberOfLines={1}>
                  {now}
                </Text>
              ) : null}
            </View>
            <Text
              style={{ fontFamily: fonts.extrabold, fontSize: 15, color: hit === undefined ? c.fg : hit ? c.good : c.danger }}
              accessibilityLabel={hit === undefined ? pick : `${pick}, ${hit ? (final ? 'acertou' : 'dando certo') : final ? 'errou' : 'dando errado'}`}>
              {pick}
              {hit !== undefined ? (hit ? ' ▲' : ' ▼') : ''}
            </Text>
          </View>
        );
      })}
      {mine.correct !== null ? (
        <>
          <GradientBar value={mine.correct / 3} from={fixed.lime} to={fixed.cyan} />
          <Text style={[styles.body, { color: c.muted }]}>
            {mine.provisional ? `${mine.correct} de 3 certos até agora` : `${mine.correct} de 3 certos`} ·{' '}
            <Text style={{ fontFamily: fonts.extrabold, color: c.fg }}>
              {mine.points} {mine.points === 1 ? 'ponto' : 'pontos'}
            </Text>
            {mine.provisional && final ? ' · apurando' : ''}
          </Text>
        </>
      ) : null}
    </View>
  );
}

function Legend({ n, title, points }: { n: number; title: string; points: number }) {
  const c = usePalette();
  return (
    <Text style={[styles.legend, { color: c.fg }]}>
      {n} · {title} <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: c.subtle }}>+{points}</Text>
    </Text>
  );
}

/** Formulário: vencedor (+1), margem (+2) e MVP (+3). Dá para mudar até a bola subir. */
function ShotCallForm({ gameId, home, away, shotCall }: { gameId: string; home: Team; away: Team; shotCall: GameShotCall }) {
  const c = usePalette();
  const qc = useQueryClient();
  const mine = shotCall.mine;
  const [winner, setWinner] = useState<number | null>(mine?.winner_team_id ?? null);
  const [band, setBand] = useState<MarginBand | null>(mine?.margin_band ?? null);
  const [mvp, setMvp] = useState<number | null>(mine?.mvp?.id ?? null);
  const [picking, setPicking] = useState(!mine?.mvp);
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<number | 'all'>('all');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const teams = [away, home];
  const teamOf = (id: number) => (id === home.id ? home : away);
  const chosen = shotCall.candidates.find((x) => x.id === mvp) ?? null;
  const dirty = winner !== (mine?.winner_team_id ?? null) || band !== (mine?.margin_band ?? null) || mvp !== (mine?.mvp?.id ?? null);

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    return shotCall.candidates.filter(
      (x) => (teamFilter === 'all' || x.team_id === teamFilter) && (!q || x.name.toLocaleLowerCase('pt-BR').includes(q)),
    );
  }, [shotCall.candidates, query, teamFilter]);

  const tap = () => void Haptics.selectionAsync();

  async function submit() {
    if (!winner || !band || !mvp) {
      setError('Escolha o vencedor, a margem e o MVP.');
      return;
    }
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      await api(`/games/${gameId}/shot-call`, { method: 'PUT', body: { winner_team_id: winner, margin_band: band, mvp_player_id: mvp } });
      setSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void qc.invalidateQueries({ queryKey: ['game', gameId] });
      void qc.invalidateQueries({ queryKey: ['games'] });
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.field('game') ?? e.field('winner_team_id') ?? e.field('margin_band') ?? e.field('mvp_player_id') ?? e.message)
          : 'Não deu certo.',
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setPending(false);
    }
  }

  const candidateRow = (x: MvpCandidate) => {
    const team = teamOf(x.team_id);
    const active = x.id === mvp;
    return (
      <Pressable
        key={x.id}
        onPress={() => {
          tap();
          setMvp(x.id);
          setPicking(false);
          setSaved(false);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [styles.cand, (active || pressed) && { backgroundColor: active ? c.boostBg : c.surface }]}>
        <View style={[styles.stick, { backgroundColor: teamAccent(team) }]} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.candName, { color: c.fg }]} numberOfLines={1}>
            {x.name}
          </Text>
          <Text style={[styles.small, { color: c.subtle }]}>
            {team.tricode}
            {x.position ? ` · ${x.position}` : ''} · {formatAverage(x.average)}
          </Text>
        </View>
        {active ? <Check color={c.boost} /> : null}
      </Pressable>
    );
  };

  return (
    <View style={styles.gap16}>
      <Text style={[styles.boostNote, { backgroundColor: c.boostBg, color: c.boostText }]}>
        Cada acerto vira boost no seu time do fantasy nesta rodada: vencedor +1%, margem +2%, MVP +3%.
      </Text>

      <View>
        <Legend n={1} title="VENCEDOR" points={1} />
        <View style={styles.row2}>
          {teams.map((t) => {
            const active = winner === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  tap();
                  setWinner(t.id);
                  setSaved(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.winner, active ? { backgroundColor: fixed.cyan, borderColor: c.ink } : { backgroundColor: c.panel, borderColor: c.surface }]}>
                {active ? <Check color="#0a0a0a" /> : null}
                <Text style={{ fontFamily: fonts.display, fontSize: 16, color: active ? '#0a0a0a' : c.fg }}>{t.tricode}</Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: active ? 'rgba(10,10,10,0.7)' : c.subtle }}>
                  {t.id === home.id ? 'casa' : 'fora'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View>
        <Legend n={2} title="MARGEM" points={2} />
        <View style={styles.row4}>
          {bands.map((b) => {
            const active = band === b;
            return (
              <Pressable
                key={b}
                onPress={() => {
                  tap();
                  setBand(b);
                  setSaved(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Vence por ${bandLabel[b]} pontos`}
                accessibilityState={{ selected: active }}
                style={[styles.band, active ? { backgroundColor: fixed.lime, borderColor: c.ink } : { backgroundColor: c.panel, borderColor: c.surface }]}>
                <Text style={{ fontFamily: fonts.extrabold, fontSize: 14, color: active ? '#0a0a0a' : c.fg }}>{bandLabel[b]}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View>
        <Legend n={3} title="MVP DO JOGO" points={3} />
        <Text style={[styles.small, { color: c.subtle, marginBottom: 8 }]}>Quem fizer mais pontos fantasy na partida.</Text>
        {chosen && !picking ? (
          <View style={[styles.chosen, { borderColor: c.boost, backgroundColor: c.boostBg }]}>
            <View style={[styles.stick, { height: 40, backgroundColor: teamAccent(teamOf(chosen.team_id)) }]} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.candName, { color: c.fg }]} numberOfLines={1}>
                {chosen.name}
              </Text>
              <Text style={[styles.small, { color: c.muted }]}>
                {teamOf(chosen.team_id).tricode} · {formatAverage(chosen.average)}
              </Text>
            </View>
            <Pressable onPress={() => setPicking(true)} hitSlop={10} accessibilityRole="button">
              <Text style={{ fontFamily: fonts.extrabold, fontSize: 14, color: c.boostText }}>Trocar</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.picker, { backgroundColor: c.panel, borderColor: c.surface }]}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar jogador"
              placeholderTextColor={c.subtle}
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={[styles.search, { color: c.fg, backgroundColor: c.ground, borderColor: c.surface }]}
            />
            <View style={styles.filters}>
              {(['all', away, home] as const).map((t) => {
                const id = t === 'all' ? 'all' : t.id;
                const active = teamFilter === id;
                return (
                  <Pressable
                    key={String(id)}
                    onPress={() => setTeamFilter(id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.filter, { backgroundColor: active ? c.chalk : c.surface }]}>
                    <Text style={{ fontFamily: fonts.extrabold, fontSize: 12, color: active ? '#0a0a0a' : c.fg }}>
                      {t === 'all' ? 'Todos' : t.tricode}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {list.length ? (
                list.map(candidateRow)
              ) : (
                <Text style={[styles.body, { color: c.subtle, padding: 12 }]}>Ninguém com esse nome.</Text>
              )}
            </ScrollView>
          </View>
        )}
      </View>

      <View style={styles.gap8}>
        <BrandButton
          label={pending ? 'Cravando…' : mine ? 'Atualizar palpite' : 'Cravar palpite'}
          variant="hype"
          onPress={submit}
          loading={pending}
          disabled={!dirty && !!mine}
        />
        <Text
          style={[
            styles.body,
            { textAlign: 'center', fontFamily: error || saved || (mine && !dirty) ? fonts.bold : fonts.sans },
            { color: error ? c.danger : saved || (mine && !dirty) ? c.good : c.subtle },
          ]}
          accessibilityLiveRegion="polite">
          {error ?? (saved || (mine && !dirty) ? 'Palpite cravado. Dá para mudar até a bola subir.' : 'Você pode mudar até a bola subir.')}
        </Text>
      </View>
    </View>
  );
}

/** Painel "Seu palpite", em qualquer momento do jogo. */
export function ShotCallPanel({ game, onLock }: { game: GameDetail; onLock: () => void }) {
  const c = usePalette();
  const sc = game.shot_call;
  const final = game.status === 'FINAL';
  const badge = !sc.locked ? (sc.mine ? 'CRAVADO' : 'ABERTO') : final && sc.mine && !sc.mine.provisional ? 'APURADO' : 'TRAVADO';

  return (
    <View style={styles.gap12}>
      <Slab faceStyle={styles.panel}>
        <View style={styles.panelHead}>
          <Text style={[styles.h2, { color: c.fg }]}>SEU PALPITE</Text>
          <Stamp bg={badge === 'ABERTO' ? fixed.lime : badge === 'CRAVADO' ? fixed.cyan : c.chalk} tilt={3}>
            {badge}
          </Stamp>
        </View>

        {!sc.locked ? (
          <>
            <View style={[styles.matchup, { borderColor: c.ink }]}>
              <MatchupBackdrop away={game.away.primary_color} home={game.home.primary_color} />
              <View>
                <Text style={styles.mTri}>{game.away.tricode}</Text>
                <Text style={styles.mSide}>fora</Text>
              </View>
              {/* Buzzer beater: o arremesso que sai antes da buzina e cai com o relógio zerado. */}
              <LockCountdown lockAt={sc.lock_at} label="BUZZER BEATER" onZero={onLock} />
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.mTri}>{game.home.tricode}</Text>
                <Text style={styles.mSide}>casa</Text>
              </View>
            </View>
            <ShotCallForm gameId={game.id} home={game.home} away={game.away} shotCall={sc} />
          </>
        ) : (
          <Locked game={game} />
        )}
      </Slab>
      <Accuracy accuracy={sc.accuracy} />
    </View>
  );
}

const ink = { textShadowColor: '#0a0a0a', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0.1 };

const styles = StyleSheet.create({
  gap8: { gap: 8 },
  gap12: { gap: 12 },
  gap16: { gap: 18 },
  panel: { padding: 16, gap: 16 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h2: { fontFamily: fonts.display, fontSize: 17 },
  matchup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  mTri: { fontFamily: fonts.display, fontSize: 20, color: '#f6f4ee', ...ink },
  mSide: { fontFamily: fonts.bold, fontSize: 11, color: '#f6f4ee' },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.semibold, fontSize: 12 },
  track: { height: 10, borderRadius: 999, overflow: 'hidden' },
  acc: { borderWidth: 2, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, gap: 6 },
  accText: { fontFamily: fonts.extrabold, fontSize: 14 },
  lockedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  legend: { fontFamily: fonts.display, fontSize: 14, marginBottom: 8 },
  boostNote: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 17, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, overflow: 'hidden' },
  row2: { flexDirection: 'row', gap: 10 },
  winner: { flex: 1, height: 52, borderWidth: 2, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  row4: { flexDirection: 'row', gap: 8 },
  band: { flex: 1, height: 46, borderWidth: 2, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
  picker: { borderWidth: 2, borderRadius: 18, padding: 8, gap: 8 },
  search: { height: 42, borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, fontFamily: fonts.semibold, fontSize: 15 },
  filters: { flexDirection: 'row', gap: 6 },
  filter: { height: 36, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center' },
  cand: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  candName: { fontFamily: fonts.extrabold, fontSize: 15 },
  stick: { width: 6, height: 32, borderRadius: 3 },
});
