import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Avatar } from '@/components/cosmetics/avatar';
import { LiveBadge } from '@/components/ui';
import { boardLabel, formatScore, standingsPeriodLabel } from '@/lib/labels';
import type { StandingRow, Standings as StandingsData, StandingsBoard, StandingsPeriod } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';
import { to } from '@/lib/links';

/** A partir de quantas linhas a minha posição ganha a linha de destaque embaixo. */
const STICKY_FROM = 8;

export type StandingsQuery = { board?: StandingsBoard; period?: StandingsPeriod; round?: number };

const openProfile = (row: StandingRow) => row.user.handle && router.push(to.user(row.user.handle));

/** Ranking da liga (Standings do web): quadro, período, pódio, lista e a minha posição. */
export function Standings({ standings, onChange }: { standings: StandingsData; onChange: (q: StandingsQuery) => void }) {
  const c = usePalette();
  const { data: rows, meta } = standings;
  const { board, period, round } = meta;
  const showPeriods = board !== 'patrimony';

  const podium = rows.length >= 3 && rows[0].score !== null ? rows.slice(0, 3) : [];
  const rest = rows.slice(podium.length);
  const meVisible = rows.some((r) => r.is_me);
  const onPodium = podium.some((r) => r.is_me);
  const showMeBar = meta.me !== null && !onPodium && (!meVisible || rows.length > STICKY_FROM);

  const scope = !round
    ? null
    : board === 'patrimony'
      ? `Patrimônio na rodada ${round.number}`
      : period === 'round'
        ? `Rodada ${round.number}`
        : period === 'month'
          ? `Mês de ${round.month}, até a rodada ${round.number}`
          : `Temporada, até a rodada ${round.number}`;

  const i = round ? meta.rounds.indexOf(round.number) : -1;
  const prev = meta.rounds[i - 1];
  const next = meta.rounds[i + 1];

  return (
    <View style={styles.wrap}>
      {meta.boards.length > 1 ? (
        <View style={[styles.boards, { backgroundColor: c.panel, borderColor: c.surface }]}>
          {meta.boards.map((b) => {
            const active = b === board;
            return (
              <Pressable
                key={b}
                onPress={() => onChange({ board: b, period })}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.board, active && { backgroundColor: c.fantasy, borderColor: c.ink, borderWidth: 2 }]}>
                <Text style={{ fontFamily: fonts.extrabold, fontSize: 13, color: active ? c.onFantasy : c.muted }}>{boardLabel[b]}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.controls}>
        {showPeriods ? (
          <View style={styles.periods}>
            {(['round', 'month', 'season'] as const).map((p) => {
              const active = p === period;
              return (
                <Pressable
                  key={p}
                  onPress={() => onChange({ board, period: p })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.period, active ? { borderWidth: 2, borderColor: c.fg } : { backgroundColor: c.surface }]}>
                  <Text style={{ fontFamily: fonts.extrabold, fontSize: 13, color: active ? c.fg : c.muted }}>{standingsPeriodLabel[p]}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View />
        )}
        {round && period === 'round' ? (
          <View style={styles.stepper}>
            <Step label="‹" target={prev} onPress={() => onChange({ board, period, round: prev })} />
            <Text style={[styles.stepText, { color: c.fg }]}>Rodada {round.number}</Text>
            <Step label="›" target={next} onPress={() => onChange({ board, period, round: next })} />
          </View>
        ) : null}
      </View>

      {scope ? (
        <View style={styles.scope}>
          <Text style={[styles.small, { color: c.subtle }]}>{scope}</Text>
          {round?.live ? (
            <LiveBadge size="sm" />
          ) : round?.provisional ? (
            <Text style={[styles.partial, { backgroundColor: c.surface, color: c.muted }]}>PARCIAL</Text>
          ) : null}
        </View>
      ) : null}
      {round?.provisional ? (
        <Text style={[styles.tiny, { color: c.subtle }]}>
          {board === 'shotcall'
            ? 'A rodada ainda não foi apurada: conta os palpites já apurados e, nos jogos rolando, quanto valeriam se acabassem agora.'
            : 'A rodada ainda não foi apurada: conta os jogos encerrados e os que estão rolando, com o boost dos palpites já apurados.'}
        </Text>
      ) : null}

      {rows.length === 0 ? (
        <Text style={[styles.empty, { color: c.muted, borderColor: c.surface }]}>Ninguém pontuou ainda.</Text>
      ) : (
        <>
          {podium.length === 3 ? <Podium rows={podium} board={board} /> : null}
          <View style={styles.list}>
            {rest.map((row) => (
              <RankRow key={row.user.id} row={row} board={board} />
            ))}
          </View>
          {meta.total > rows.length ? (
            <Text style={[styles.small, { color: c.subtle }]}>
              Mostrando os {rows.length} primeiros de {meta.total.toLocaleString('pt-BR')}.
            </Text>
          ) : null}
        </>
      )}

      {showMeBar && meta.me ? (
        <RankRow row={meta.me} board={board} highlight label={meVisible ? 'Você' : `Você · ${meta.me.rank}º de ${meta.total}`} />
      ) : null}
    </View>
  );
}

function Step({ label, target, onPress }: { label: string; target: number | undefined; onPress: () => void }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={!target}
      accessibilityRole="button"
      accessibilityLabel={target ? `Rodada ${target}` : undefined}
      style={[styles.arrow, { backgroundColor: c.surface, opacity: target ? 1 : 0.3 }]}>
      <Text style={{ fontFamily: fonts.extrabold, fontSize: 18, color: c.fg }}>{label}</Text>
    </Pressable>
  );
}

const podiumLook = {
  1: { h: 100, bg: fixed.yellow, ring: '#FFC83D', num: 36 },
  2: { h: 74, bg: '#C9D1DC', ring: '#C9D1DC', num: 30 },
  3: { h: 58, bg: '#FF5A1F', ring: '#FF5A1F', num: 24 },
} as const;

function Podium({ rows, board }: { rows: StandingRow[]; board: StandingsBoard }) {
  const c = usePalette();
  // Na tela, 2º, 1º e 3º da esquerda para a direita.
  const order = [rows[1], rows[0], rows[2]];
  return (
    <View style={styles.podium}>
      {order.map((row) => {
        const place = row.rank as 1 | 2 | 3;
        const look = podiumLook[place] ?? podiumLook[3];
        return (
          <Pressable
            key={row.user.id}
            onPress={() => openProfile(row)}
            accessibilityRole="button"
            accessibilityLabel={`${row.rank}º lugar: ${row.is_me ? 'você' : row.user.name}, ${formatScore(board, row.score)}`}
            style={styles.place}>
            {place === 1 ? (
              <Svg width={30} height={22} viewBox="0 0 40 30">
                <Path d="M4 28h32M6 28 3 6l10 8 7-12 7 12 10-8-3 22" fill="#FFC83D" stroke="#0A0A0A" strokeWidth={2.5} strokeLinejoin="round" />
              </Svg>
            ) : null}
            <View style={{ padding: 3, borderRadius: 99, backgroundColor: look.ring }}>
              <Avatar user={row.user} size={place === 1 ? 'md' : 'sm'} />
            </View>
            <Text style={[styles.who, { color: row.is_me ? c.good : c.fg }]} numberOfLines={1}>
              {row.is_me ? 'Você' : `@${row.user.handle}`}
            </Text>
            <View style={[styles.block, { height: look.h, backgroundColor: look.bg, borderColor: c.ink }]}>
              <Text style={{ fontFamily: fonts.score, fontSize: look.num, color: '#0a0a0a' }}>{row.rank}</Text>
              <Text style={{ fontFamily: fonts.extrabold, fontSize: 11, color: '#0a0a0a' }}>{formatScore(board, row.score)}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function Move({ move, onLime }: { move: number | null; onLime: boolean }) {
  const c = usePalette();
  if (move === null) return <View style={{ width: 32 }} />;
  const text = move === 0 ? '–' : move > 0 ? `▲${move}` : `▼${-move}`;
  const color = onLime ? '#0a0a0a' : move === 0 ? c.subtle : move > 0 ? c.good : c.danger;
  return (
    <Text
      style={{ width: 32, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 12, color }}
      accessibilityLabel={move === 0 ? 'manteve a posição' : move > 0 ? `subiu ${move}` : `caiu ${-move}`}>
      {text}
    </Text>
  );
}

function RankRow({ row, board, highlight = false, label }: { row: StandingRow; board: StandingsBoard; highlight?: boolean; label?: string }) {
  const c = usePalette();
  const fg = highlight ? '#0a0a0a' : c.fg;
  return (
    <Pressable
      onPress={() => openProfile(row)}
      accessibilityRole="button"
      style={[
        styles.row,
        highlight
          ? { backgroundColor: fixed.lime, borderWidth: 2, borderColor: c.ink }
          : row.is_me
            ? { backgroundColor: c.surface, borderWidth: 2, borderColor: fixed.lime }
            : { backgroundColor: c.panel },
      ]}>
      <Text style={[styles.rowRank, { color: fg }]}>{row.rank}</Text>
      <Avatar user={row.user} size="xs" />
      <Text style={[styles.rowName, { color: fg }]} numberOfLines={1}>
        {label ?? (row.is_me ? 'Você' : row.user.name)}
        {!label && !row.is_me ? <Text style={{ color: highlight ? fg : c.link }}> @{row.user.handle}</Text> : null}
      </Text>
      <Move move={row.move} onLime={highlight} />
      <Text style={[styles.rowScore, { color: fg }]}>{formatScore(board, row.score)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  boards: { flexDirection: 'row', gap: 6, borderWidth: 2, borderRadius: 999, padding: 5 },
  board: { flex: 1, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  periods: { flexDirection: 'row', gap: 6 },
  period: { height: 36, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stepText: { minWidth: 80, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 13 },
  scope: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  tiny: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
  partial: { fontFamily: fonts.extrabold, fontSize: 11, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  empty: { fontFamily: fonts.sans, fontSize: 14, borderWidth: 2, borderStyle: 'dashed', borderRadius: 18, padding: 20 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, paddingTop: 12 },
  place: { flex: 1, maxWidth: 120, alignItems: 'center', gap: 6 },
  who: { fontFamily: fonts.extrabold, fontSize: 13, maxWidth: '100%' },
  block: { alignSelf: 'stretch', borderWidth: 2, borderTopLeftRadius: 12, borderTopRightRadius: 12, alignItems: 'center', justifyContent: 'center' },
  list: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  rowRank: { width: 30, fontFamily: fonts.score, fontSize: 20 },
  rowName: { flex: 1, minWidth: 0, fontFamily: fonts.extrabold, fontSize: 14 },
  rowScore: { minWidth: 60, textAlign: 'right', fontFamily: fonts.score, fontSize: 20 },
});
