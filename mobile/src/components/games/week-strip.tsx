import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PulseDot } from '@/components/ui';
import { dayOfMonth, weekdayShort } from '@/lib/games';
import type { GamesDay } from '@/lib/types';
import { fonts, hardShadow, usePalette } from '@/theme';

/** Faixa da semana com quantos jogos tem em cada dia, e setas para o dia anterior/seguinte com jogo. */
export function WeekStrip({ meta, onPick }: { meta: GamesDay['meta']; onPick: (day: string) => void }) {
  const c = usePalette();

  const step = (dir: 'prev' | 'next') => {
    const target = dir === 'prev' ? meta.prev_date : meta.next_date;
    return (
      <Pressable
        onPress={() => target && onPick(target)}
        disabled={!target}
        accessibilityRole="button"
        accessibilityLabel={dir === 'prev' ? 'Dia anterior com jogo' : 'Próximo dia com jogo'}
        hitSlop={6}
        style={({ pressed }) => [
          styles.arrow,
          {
            borderColor: target ? c.ink : c.surface,
            backgroundColor: target ? (pressed ? '#c6ff3d' : c.chalk) : 'transparent',
          },
        ]}>
        <Svg width={16} height={16} viewBox="0 0 18 18">
          <Path
            d={dir === 'prev' ? 'M11 3 5 9l6 6' : 'M7 3l6 6-6 6'}
            fill="none"
            stroke={target ? '#0a0a0a' : c.surface}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {step('prev')}
      <View style={styles.days}>
        {meta.week.map((d) => {
          const active = d.date === meta.date;
          const today = d.date === meta.today;
          const fg = active ? c.onBrand : d.games ? c.fg : c.subtle;
          return (
            <Pressable
              key={d.date}
              onPress={() => onPick(d.date)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${today ? 'Hoje, ' : ''}${weekdayShort(d.date)} ${dayOfMonth(d.date)}: ${d.games} jogo(s)${d.live ? `, ${d.live} ao vivo` : ''}`}
              style={styles.dayWrap}>
              {active ? <View style={[styles.dayShadow, { backgroundColor: c.ink }]} /> : null}
              <View
                style={[
                  styles.day,
                  {
                    borderColor: active ? c.ink : c.surface,
                    backgroundColor: active ? c.brand : d.games ? c.panel : 'transparent',
                  },
                ]}>
                <Text style={[styles.weekday, { color: fg }]}>{today ? 'HOJE' : weekdayShort(d.date)}</Text>
                <Text style={[styles.num, { color: fg }]}>{dayOfMonth(d.date)}</Text>
                <View style={styles.dots}>
                  {d.live ? (
                    <PulseDot color={active ? c.ink : c.danger} size={6} />
                  ) : (
                    Array.from({ length: Math.min(d.games, 5) }, (_, i) => (
                      <View key={i} style={[styles.dot, { backgroundColor: active ? c.ink : c.muted }]} />
                    ))
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
      {step('next')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  days: { flex: 1, flexDirection: 'row', gap: 4 },
  dayWrap: { flex: 1 },
  dayShadow: { position: 'absolute', top: hardShadow.sm, left: hardShadow.sm, right: -hardShadow.sm + 2, bottom: -hardShadow.sm, borderRadius: 12 },
  day: { height: 64, borderWidth: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 1 },
  weekday: { fontFamily: fonts.extrabold, fontSize: 9 },
  num: { fontFamily: fonts.score, fontSize: 22, lineHeight: 26 },
  dots: { height: 6, flexDirection: 'row', alignItems: 'center', gap: 2 },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
