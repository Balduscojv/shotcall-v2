import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GradientBar } from '@/components/games/shot-call';
import { fpoints } from '@/lib/fantasy';
import type { ShotCallBoost } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Boost de palpites (BoostCard do web): os acertos de shot call na rodada multiplicam os pontos do time. */
export function BoostCard({ boost, basePoints }: { boost: ShotCallBoost | null; basePoints?: number }) {
  const c = usePalette();
  const value = boost?.value ?? 0;
  const cap = boost?.cap ?? 0.3;
  const hits = boost?.hits;
  const capped = !!boost && boost.raw > boost.cap;
  const strong = { fontFamily: fonts.extrabold, color: c.fg };

  return (
    <View style={[styles.card, { borderColor: c.boost, backgroundColor: c.boostBg }]}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: c.fg }]}>BOOST DE PALPITES</Text>
        <Text style={[styles.value, { color: c.boostText }]}>+{pct(value)}</Text>
      </View>
      <GradientBar value={value / cap} from={c.boost} to={c.boostEnd} />
      <Text style={[styles.body, { color: c.muted }]}>
        {boost && boost.calls > 0 && hits ? (
          <>
            {hits.winner} {hits.winner === 1 ? 'vencedor' : 'vencedores'}, {hits.margin} {hits.margin === 1 ? 'margem' : 'margens'} e {hits.mvp}{' '}
            {hits.mvp === 1 ? 'MVP' : 'MVPs'} certos em {boost.calls} {boost.calls === 1 ? 'palpite apurado' : 'palpites apurados'}
            {capped ? ` · no teto de +${pct(cap)}` : ` · até +${pct(cap)}`}.
            {basePoints !== undefined && value > 0 ? (
              <>
                {' '}
                Vale <Text style={strong}>+{fpoints(basePoints * value)}</Text> pontos agora.
              </>
            ) : null}
          </>
        ) : (
          <>
            Acerte palpites nos jogos da rodada para multiplicar os pontos do time: vencedor <Text style={strong}>+1%</Text>, margem{' '}
            <Text style={strong}>+2%</Text>, MVP do jogo <Text style={strong}>+3%</Text>, até +{pct(cap)}.
          </>
        )}
      </Text>
      <Pressable onPress={() => router.navigate('/jogos')} accessibilityRole="link" hitSlop={8}>
        <Text style={[styles.link, { color: c.link }]}>Palpitar nos jogos →</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 2, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontFamily: fonts.display, fontSize: 14 },
  value: { fontFamily: fonts.score, fontSize: 28 },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  link: { fontFamily: fonts.bold, fontSize: 14 },
});
