import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { LeagueCrest } from '@/components/profile/trophy-shelf';
import { Slab } from '@/components/slab';
import { ErrorState, Loading } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { to } from '@/lib/links';
import { competitionLabel } from '@/lib/labels';
import type { LeagueInvite } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Link de convite (web: /ligas/convite/[code]): mostra a liga e entra com um toque. */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const c = usePalette();
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['invite', code],
    queryFn: () => api<{ data: LeagueInvite }>(`/leagues/invite/${encodeURIComponent(code)}`).then((r) => r.data),
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const league = q.data;
  const full = league.members_count >= league.max_members;

  async function join() {
    setPending(true);
    setError(null);
    try {
      const { data } = await api<{ data: { slug: string } }>('/leagues/join', { body: { code } });
      void qc.invalidateQueries({ queryKey: ['leagues'] });
      router.replace(to.league(data.slug));
    } catch (e) {
      setError(errorText(e, 'code'));
      setPending(false);
    }
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.scroll}>
      <Slab depth="lg" radius={26} faceStyle={styles.card}>
        <Pressable onPress={() => league.owner.handle && router.push(to.user(league.owner.handle))}>
          <Text style={[styles.lead, { color: c.muted }]}>
            <Text style={{ color: c.link }}>@{league.owner.handle}</Text> te chamou para
          </Text>
        </Pressable>
        <LeagueCrest name={league.name} color={league.color} width={78} height={86} />
        <Text style={[styles.h1, { color: c.fg }]}>{league.name.toUpperCase()}</Text>
        <Text style={[styles.small, { color: c.muted }]}>
          {league.members_count} de {league.max_members} membros · {league.competitions.map((x) => competitionLabel[x]).join(' + ')}
        </Text>
        {league.description ? <Text style={[styles.body, { color: c.muted }]}>{league.description}</Text> : null}

        {league.is_member ? (
          <BrandButton label="Você já está nela · abrir" onPress={() => router.replace(to.league(league.slug))} style={styles.full} />
        ) : full ? (
          <Text style={[styles.body, { color: c.danger, fontFamily: fonts.bold }]}>Essa liga está cheia.</Text>
        ) : (
          <BrandButton label="Entrar na liga" variant="hype" onPress={join} loading={pending} style={styles.full} />
        )}
        {error ? <Text style={[styles.small, { color: c.danger, fontFamily: fonts.bold }]}>{error}</Text> : null}
      </Slab>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingTop: 32 },
  card: { alignItems: 'center', gap: 12, padding: 24 },
  lead: { fontFamily: fonts.bold, fontSize: 15 },
  h1: { fontFamily: fonts.display, fontSize: 22, textAlign: 'center' },
  small: { fontFamily: fonts.sans, fontSize: 13, textAlign: 'center' },
  body: { fontFamily: fonts.sans, fontSize: 15, textAlign: 'center' },
  full: { alignSelf: 'stretch' },
});
