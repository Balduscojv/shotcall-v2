// Painéis da tela do jogo depois que a bola sobe: duelo dos times, líderes, pontos por quarto e box score.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TeamLogo } from '@/components/nba';
import { Slab } from '@/components/slab';
import { SectionTitle } from '@/components/ui';
import { leader, periodLabel, teamAccent } from '@/lib/games';
import { to } from '@/lib/links';
import type { BoxLine, GameDetail, Leader, Team, TeamSheet } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

type Totals = TeamSheet['totals'];

const ratio = (m: number, a: number) => (a > 0 ? m / a : 0);
const pctText = (m: number, a: number) => (a > 0 ? `${Math.round((m / a) * 100)}%` : '—');

const duelRows: { label: string; value: (t: Totals) => number; show: (t: Totals) => [string, string?]; lowerIsBetter?: boolean }[] = [
  { label: 'Arremessos', value: (t) => ratio(t.fgm, t.fga), show: (t) => [pctText(t.fgm, t.fga), `${t.fgm}/${t.fga}`] },
  { label: 'Bolas de 3', value: (t) => t.fg3m, show: (t) => [String(t.fg3m)] },
  { label: 'Lances livres', value: (t) => ratio(t.ftm, t.fta), show: (t) => [pctText(t.ftm, t.fta), `${t.ftm}/${t.fta}`] },
  { label: 'Rebotes', value: (t) => t.reb, show: (t) => [String(t.reb)] },
  { label: 'Assistências', value: (t) => t.ast, show: (t) => [String(t.ast)] },
  { label: 'Roubos', value: (t) => t.stl, show: (t) => [String(t.stl)] },
  { label: 'Tocos', value: (t) => t.blk, show: (t) => [String(t.blk)] },
  { label: 'Erros', value: (t) => t.tov, show: (t) => [String(t.tov)], lowerIsBetter: true },
];

function TeamTag({ team, right }: { team: Team; right?: boolean }) {
  const c = usePalette();
  return (
    <View style={[styles.tag, right && { flexDirection: 'row-reverse' }]}>
      <TeamLogo team={team} size={22} />
      <Text style={[styles.tagText, { color: c.fg }]}>{team.tricode}</Text>
    </View>
  );
}

/** Duelo dos times (TeamDuel do web): uma linha por número, barra dividida nas cores dos dois. */
export function TeamDuel({ game }: { game: GameDetail }) {
  const c = usePalette();
  const away = game.teams.away.totals;
  const home = game.teams.home.totals;
  const [awayColor, homeColor] = [teamAccent(game.away), teamAccent(game.home)];

  return (
    <Slab faceStyle={styles.duel}>
      <View style={styles.duelHead}>
        <TeamTag team={game.away} />
        <Text style={[styles.duelTitle, { color: c.subtle }]}>DUELO</Text>
        <TeamTag team={game.home} right />
      </View>
      {duelRows.map((row) => {
        const [a, h] = [row.value(away), row.value(home)];
        const better = a === h ? null : a > h !== !!row.lowerIsBetter ? 'away' : 'home';
        const [wa, wh] = row.lowerIsBetter ? [h, a] : [a, h];
        const share = wa + wh > 0 ? (wa / (wa + wh)) * 100 : 50;
        const [aMain, aSub] = row.show(away);
        const [hMain, hSub] = row.show(home);
        const num = (side: 'away' | 'home') => ({
          fontFamily: better === side ? fonts.extrabold : fonts.bold,
          color: better === side ? c.fg : c.muted,
        });
        return (
          <View key={row.label} style={styles.duelRow}>
            <View style={styles.duelNums}>
              <Text style={[styles.duelNum, num('away')]}>
                {aMain}
                {aSub ? <Text style={[styles.duelSub, { color: c.subtle }]}> {aSub}</Text> : null}
              </Text>
              <Text style={[styles.duelLabel, { color: c.subtle }]}>{row.label.toUpperCase()}</Text>
              <Text style={[styles.duelNum, num('home'), { textAlign: 'right' }]}>
                {hSub ? <Text style={[styles.duelSub, { color: c.subtle }]}>{hSub} </Text> : null}
                {hMain}
              </Text>
            </View>
            <View style={styles.bar}>
              <View style={{ width: `${share}%`, backgroundColor: awayColor, opacity: better === 'home' ? 0.4 : 1, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
              <View style={{ flex: 1, backgroundColor: homeColor, opacity: better === 'away' ? 0.4 : 1, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
            </View>
          </View>
        );
      })}
    </Slab>
  );
}

const leaderCats: { key: keyof TeamSheet['leaders']; title: string; unit: string }[] = [
  { key: 'pts', title: 'Pontos', unit: 'PTS' },
  { key: 'reb', title: 'Rebotes', unit: 'REB' },
  { key: 'ast', title: 'Assistências', unit: 'AST' },
];

function LeaderLine({ team, leader: l, best }: { team: Team; leader: Leader; best: boolean }) {
  const c = usePalette();
  return (
    <Pressable
      disabled={!l}
      onPress={() => l && router.push(to.player(l.player_id))}
      accessibilityRole="button"
      style={styles.leaderLine}>
      <View style={[styles.stick, { backgroundColor: teamAccent(team) }]} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: best ? fonts.extrabold : fonts.bold, fontSize: 15, color: best ? c.fg : c.muted }} numberOfLines={1}>
          {l?.name ?? '—'}
        </Text>
        <Text style={{ fontFamily: fonts.display, fontSize: 11, color: c.subtle }}>{team.tricode}</Text>
      </View>
      <Text style={{ fontFamily: fonts.score, fontSize: 28, color: best ? fixed.yellow : c.muted }}>{l?.value ?? 0}</Text>
    </Pressable>
  );
}

/** Líderes por categoria (LeadersPanel do web). */
export function LeadersPanel({ game }: { game: GameDetail }) {
  const c = usePalette();
  return (
    <View style={styles.gap10}>
      <SectionTitle>LÍDERES</SectionTitle>
      {leaderCats.map(({ key, title, unit }) => {
        const a = game.teams.away.leaders[key];
        const h = game.teams.home.leaders[key];
        const [av, hv] = [a?.value ?? 0, h?.value ?? 0];
        return (
          <View key={key} style={[styles.leaderCard, { backgroundColor: c.panel, borderColor: c.surface }]}>
            <View style={styles.leaderHead}>
              <Text style={[styles.leaderTitle, { color: c.subtle }]}>{title.toUpperCase()}</Text>
              <Text style={[styles.leaderTitle, { color: c.subtle }]}>{unit}</Text>
            </View>
            <LeaderLine team={game.away} leader={a} best={av > hv} />
            <LeaderLine team={game.home} leader={h} best={hv > av} />
          </View>
        );
      })}
    </View>
  );
}

/** Pontos por quarto. */
export function Quarters({ game }: { game: GameDetail }) {
  const c = usePalette();
  const best = (p: GameDetail['periods'][number]) =>
    p.home_points === p.away_points ? null : p.home_points > p.away_points ? 'home' : 'away';

  return (
    <View style={styles.gap10}>
      <SectionTitle>PONTOS POR QUARTO</SectionTitle>
      <View style={[styles.table, { backgroundColor: c.panel, borderColor: c.surface }]}>
        <View style={styles.tr}>
          <Text style={[styles.th, styles.first]} />
          {game.periods.map((p) => (
            <Text key={p.period} style={[styles.th, { color: c.subtle }]}>
              {p.period <= 4 ? p.period : periodLabel(p.period)}
            </Text>
          ))}
          <Text style={[styles.th, { color: c.subtle }]}>T</Text>
        </View>
        {(['away', 'home'] as const).map((side) => (
          <View key={side} style={[styles.tr, { borderTopWidth: 2, borderColor: c.surface }]}>
            <Text style={[styles.th, styles.first, { fontFamily: fonts.display, color: c.fg }]}>{game[side].tricode}</Text>
            {game.periods.map((p) => (
              <Text
                key={p.period}
                style={[styles.td, { color: best(p) === side ? c.good : c.fg, fontFamily: best(p) === side ? fonts.extrabold : fonts.semibold }]}>
                {side === 'home' ? p.home_points : p.away_points}
              </Text>
            ))}
            <Text style={[styles.td, { fontFamily: fonts.extrabold, color: leader(game) === side ? fixed.yellow : c.fg }]}>
              {side === 'home' ? game.home_score : game.away_score}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const boxCols: [keyof BoxLine, string][] = [
  ['minutes', 'MIN'],
  ['pts', 'PTS'],
  ['reb', 'REB'],
  ['ast', 'AST'],
  ['stl', 'ROB'],
  ['blk', 'TOC'],
  ['tov', 'ERR'],
];

/** Box score de um time: tabela que desliza para o lado, nome do jogador sempre visível. */
export function BoxScore({ team, sheet }: { team: Team; sheet: TeamSheet }) {
  const c = usePalette();
  const played = sheet.players.filter((p) => p.minutes && p.minutes !== '00:00');
  const out = sheet.players.length - played.length;
  const cell = (text: string | number, opts: { strong?: boolean; color?: string } = {}) => (
    <Text style={[styles.boxTd, { fontFamily: opts.strong ? fonts.extrabold : fonts.semibold, color: opts.color ?? (opts.strong ? c.fg : c.muted) }]}>
      {text}
    </Text>
  );

  return (
    <View style={styles.gap10}>
      <View style={styles.boxHead}>
        <View style={[styles.swatch, { backgroundColor: teamAccent(team), borderColor: c.ink }]} />
        <Text style={[styles.boxTitle, { color: c.fg }]} numberOfLines={1}>
          {team.city.toUpperCase()} {team.name.toUpperCase()}
        </Text>
      </View>
      {played.length === 0 ? (
        <Text style={{ fontFamily: fonts.sans, color: c.muted }}>Sem estatísticas ainda.</Text>
      ) : (
        <View style={[styles.boxWrap, { backgroundColor: c.panel, borderColor: c.surface }]}>
          {/* Coluna fixa com os nomes. */}
          <View style={[styles.boxNames, { borderColor: c.surface }]}>
            <Text style={[styles.boxTh, styles.boxName, { color: c.subtle }]}>Jogador</Text>
            {played.map((p) => (
              <Pressable
                key={p.player_id}
                onPress={() => router.push(to.player(p.player_id))}
                style={[styles.boxRow, { borderTopWidth: 2, borderColor: c.surface }]}>
                <Text style={[styles.boxName, { fontFamily: fonts.bold, color: c.fg }]} numberOfLines={1}>
                  {p.name ?? '—'}
                  {p.position ? <Text style={{ color: c.subtle, fontSize: 11 }}> {p.position}</Text> : null}
                </Text>
              </Pressable>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={styles.boxRowH}>
                {[...boxCols.map(([, s]) => s), 'FG', '3P', 'LL', '+/-'].map((s) => (
                  <Text key={s} style={[styles.boxTh, styles.boxTd, { color: c.subtle }]}>
                    {s}
                  </Text>
                ))}
              </View>
              {played.map((p) => (
                <View key={p.player_id} style={[styles.boxRowH, styles.boxRow, { borderTopWidth: 2, borderColor: c.surface }]}>
                  {boxCols.map(([key]) => (
                    <View key={key}>{cell(p[key] ?? '—', { strong: key === 'pts' })}</View>
                  ))}
                  {cell(`${p.fgm}-${p.fga}`)}
                  {cell(p.fg3m)}
                  {cell(`${p.ftm}-${p.fta}`)}
                  {cell(p.plus_minus > 0 ? `+${p.plus_minus}` : p.plus_minus, {
                    color: p.plus_minus > 0 ? c.good : p.plus_minus < 0 ? c.danger : c.muted,
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      {out > 0 ? (
        <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: c.subtle }}>
          {out} {out === 1 ? 'jogador não entrou' : 'jogadores não entraram'}.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap10: { gap: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tagText: { fontFamily: fonts.display, fontSize: 14 },
  duel: { padding: 16, gap: 14 },
  duelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  duelTitle: { fontFamily: fonts.display, fontSize: 13 },
  duelRow: { gap: 6 },
  duelNums: { flexDirection: 'row', alignItems: 'baseline' },
  duelNum: { flex: 1, fontSize: 17 },
  duelSub: { fontFamily: fonts.semibold, fontSize: 11 },
  duelLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.5 },
  bar: { flexDirection: 'row', height: 8, gap: 2, borderRadius: 4, overflow: 'hidden' },
  leaderCard: { borderWidth: 2, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  leaderHead: { flexDirection: 'row', justifyContent: 'space-between' },
  leaderTitle: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1 },
  leaderLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stick: { width: 6, height: 34, borderRadius: 3 },
  table: { borderWidth: 2, borderRadius: 18, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center' },
  th: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 13, paddingVertical: 8 },
  first: { flex: 1.3, textAlign: 'left', paddingLeft: 12 },
  td: { flex: 1, textAlign: 'center', fontSize: 15, paddingVertical: 8, fontVariant: ['tabular-nums'] },
  boxHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: 2 },
  boxTitle: { flex: 1, fontFamily: fonts.display, fontSize: 16 },
  boxWrap: { flexDirection: 'row', borderWidth: 2, borderRadius: 18, overflow: 'hidden' },
  boxNames: { width: 150, borderRightWidth: 2 },
  boxName: { paddingHorizontal: 12, fontSize: 13 },
  boxRow: { height: 40, justifyContent: 'center' },
  boxRowH: { flexDirection: 'row', alignItems: 'center' },
  boxTh: { height: 32, lineHeight: 32, fontFamily: fonts.bold, fontSize: 11 },
  boxTd: { width: 50, textAlign: 'center', fontSize: 13, fontVariant: ['tabular-nums'] },
});
