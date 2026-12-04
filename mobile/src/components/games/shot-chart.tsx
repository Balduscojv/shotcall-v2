import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { Slab } from '@/components/slab';
import { SectionTitle } from '@/components/ui';
import { pct, periodLabel } from '@/lib/games';
import type { Shot, Team } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

// Quadra da NBA: 94 × 50 pés → 940 × 500 no SVG. Arremessos vêm em % do comprimento e da largura.
const W = 940;
const H = 500;

function HalfCourt({ mirror }: { mirror?: boolean }) {
  return (
    <G transform={mirror ? `translate(${W} 0) scale(-1 1)` : undefined}>
      <Rect x="0" y="170" width="190" height="160" />
      <Circle cx="190" cy="250" r="60" />
      <Path d="M0 30 H140 A237.5 237.5 0 0 1 140 470 H0" />
      <Line x1="40" y1="220" x2="40" y2="280" />
      <Circle cx="52.5" cy="250" r="7.5" stroke={fixed.flame} strokeOpacity={1} strokeWidth={4} />
    </G>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? { backgroundColor: c.brand, borderColor: c.ink, borderWidth: 2 } : { backgroundColor: c.surface }]}>
      <Text style={{ fontFamily: active ? fonts.extrabold : fonts.bold, fontSize: 13, color: active ? c.onBrand : c.fg }}>{label}</Text>
    </Pressable>
  );
}

/** Gráfico de lançamentos (ShotChart do web): cestas em verde-limão, erros em anel vermelho. */
export function ShotChart({ shots, home, away, periods }: { shots: Shot[]; home: Team; away: Team; periods: number[] }) {
  const c = usePalette();
  const [period, setPeriod] = useState<'all' | number>('all');
  const [team, setTeam] = useState<'all' | number>('all');

  const visible = shots.filter((s) => (period === 'all' || s.period === period) && (team === 'all' || s.team_id === team));
  const made = visible.filter((s) => s.made).length;

  return (
    <View style={styles.wrap}>
      <SectionTitle>LANÇAMENTOS</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="Todos" active={period === 'all'} onPress={() => setPeriod('all')} />
        {periods.map((p) => (
          <Chip key={p} label={periodLabel(p)} active={period === p} onPress={() => setPeriod(p)} />
        ))}
      </ScrollView>

      <Slab color="#1F3A5F" radius={18}>
        <Svg
          width="100%"
          height={undefined}
          style={{ aspectRatio: W / H }}
          viewBox={`0 0 ${W} ${H}`}
          accessibilityLabel={`Quadra com ${visible.length} arremessos: ${made} cestas e ${visible.length - made} erros.`}>
          <G fill="none" stroke="#f6f4ee" strokeOpacity={0.5} strokeWidth={3}>
            <Rect x="1.5" y="1.5" width={W - 3} height={H - 3} />
            <Line x1={W / 2} y1="0" x2={W / 2} y2={H} />
            <Circle cx={W / 2} cy={H / 2} r="60" />
            <HalfCourt />
            <HalfCourt mirror />
          </G>
          {visible.map((s) => {
            const cx = (s.x / 100) * W;
            const cy = (s.y / 100) * H;
            return s.made ? (
              <Circle key={s.n} cx={cx} cy={cy} r="11" fill={fixed.lime} stroke="#0a0a0a" strokeWidth="3" />
            ) : (
              <Circle key={s.n} cx={cx} cy={cy} r="10" fill="none" stroke="#e5283a" strokeWidth="4.5" />
            );
          })}
        </Svg>
      </Slab>

      <View style={styles.foot}>
        <View style={styles.chipsRow}>
          {(['all', away, home] as const).map((t) => {
            const id = t === 'all' ? 'all' : t.id;
            return <Chip key={String(id)} label={t === 'all' ? 'Os dois' : t.tricode} active={team === id} onPress={() => setTeam(id)} />;
          })}
        </View>
        <Text style={[styles.count, { color: c.muted }]}>
          {made}/{visible.length} · {pct(made, visible.length)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  chips: { gap: 6 },
  chipsRow: { flexDirection: 'row', gap: 6 },
  chip: { height: 34, borderRadius: 999, paddingHorizontal: 13, justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  count: { fontFamily: fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
});
