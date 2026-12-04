import { ScrollView, StyleSheet, Text } from 'react-native';

import { LeagueForm } from '@/components/leagues/league-form';
import { fonts, usePalette } from '@/theme';

/** Criar liga (web: /ligas/nova), em folha por cima da tela. */
export default function NewLeagueScreen() {
  const c = usePalette();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <Text style={[styles.sub, { color: c.muted }]}>Até 20 membros. Quem entrar depois do começo de uma rodada pontua a partir da seguinte.</Text>
      <LeagueForm />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 18 },
  sub: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
});
