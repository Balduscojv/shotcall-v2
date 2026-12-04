import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { LeagueAction } from '@/components/leagues/league-action';
import { LeagueForm } from '@/components/leagues/league-form';
import { EmptyState, ErrorState, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import type { League } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Editar liga (web: /ligas/[slug]/editar). Só o dono edita e exclui. */
export default function EditLeagueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const c = usePalette();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['league', slug], queryFn: () => api<{ data: League }>(`/leagues/${encodeURIComponent(slug)}`).then((r) => r.data) });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const league = q.data;
  if (!league.can.update) return <EmptyState title="SÓ O DONO EDITA">Peça para o dono da liga fazer a mudança.</EmptyState>;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <LeagueForm league={league} />

      <View style={[styles.danger, { borderColor: c.danger }]}>
        <Text style={[styles.h2, { color: c.fg }]}>EXCLUIR LIGA</Text>
        <Text style={[styles.body, { color: c.muted }]}>
          Some para todos os {league.members_count} membros, com o ranking e o histórico. Não dá para desfazer. Se só quer sair, passe a liga para outro
          membro na lista de membros.
        </Text>
        <LeagueAction
          slug={league.slug}
          action="delete"
          label="Excluir liga"
          variant="danger"
          confirm={[`Excluir a ${league.name} para todos os membros?`, 'Não dá para desfazer.']}
          onDone={() => {
            void qc.invalidateQueries({ queryKey: ['leagues'] });
            qc.removeQueries({ queryKey: ['league', slug] });
            router.dismissTo('/ligas');
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 28 },
  danger: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 24, padding: 18, gap: 10 },
  h2: { fontFamily: fonts.display, fontSize: 19 },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
});
