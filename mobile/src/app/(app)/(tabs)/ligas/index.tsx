import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { Box, LeagueCard, PublicLeagueRow } from '@/components/leagues/league-card';
import { TextField } from '@/components/text-field';
import { ErrorState, Loading } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { to } from '@/lib/links';
import type { ProfileLeague, PublicLeague } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

type MyLeagues = { data: ProfileLeague[]; meta: { count: number; max: number } };

/** Ligas (web: /ligas): minhas ligas com a posição, criar, entrar por código e buscar públicas. */
export default function LeaguesScreen() {
  const c = usePalette();
  const qc = useQueryClient();
  const mine = useQuery({ queryKey: ['leagues', 'mine'], queryFn: () => api<MyLeagues>('/leagues') });

  if (mine.isPending) return <Loading />;
  if (mine.isError) return <ErrorState error={mine.error} onRetry={() => void mine.refetch()} />;

  const { data: leagues, meta } = mine.data;
  const atLimit = meta.count >= meta.max;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={mine.isRefetching} onRefresh={() => void qc.invalidateQueries({ queryKey: ['leagues'] })} tintColor={c.brand} />
      }>
      <View style={styles.gap4}>
        <Text style={[styles.h1, { color: c.fg }]}>MINHAS LIGAS</Text>
        <Text style={[styles.sub, { color: c.muted }]}>
          {meta.count} de {meta.max} ligas, fora a Liga Global.
        </Text>
      </View>
      {atLimit ? (
        <Text style={[styles.sub, { color: c.subtle }]}>Você chegou ao máximo de {meta.max} ligas. Saia de uma para criar outra.</Text>
      ) : (
        <BrandButton label="Criar liga" variant="hype" onPress={() => router.push('/liga/nova')} />
      )}

      <View style={styles.gap16}>
        {leagues.map((league) => (
          <LeagueCard key={league.slug} league={league} />
        ))}
      </View>
      {meta.count === 0 ? (
        <Text style={[styles.sub, { color: c.muted }]}>Crie uma liga e chame os amigos, ou entre numa com o código que te mandaram.</Text>
      ) : null}

      <Box title="ENTRAR COM CÓDIGO">
        <Text style={[styles.sub, { color: c.muted }]}>Ligas privadas só aceitam quem tem o código de 6 letras ou o link de convite.</Text>
        <JoinByCode />
      </Box>
      <Box title="LIGAS PÚBLICAS">
        <PublicSearch />
      </Box>
    </ScrollView>
  );
}

function JoinByCode() {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setPending(true);
    setError(null);
    try {
      const { data } = await api<{ data: { slug: string } }>('/leagues/join', { body: { code } });
      void qc.invalidateQueries({ queryKey: ['leagues'] });
      setCode('');
      router.push(to.league(data.slug));
    } catch (e) {
      setError(errorText(e, 'code'));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.codeRow}>
      <View style={{ flex: 1 }}>
        <TextField
          value={code}
          onChangeText={(t) => {
            setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
            setError(null);
          }}
          placeholder="K7Q2XP"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => code.length === 6 && void join()}
          error={error}
          accessibilityLabel="Código da liga"
          style={styles.codeInput}
        />
      </View>
      <BrandButton label="Entrar" size="md" onPress={join} loading={pending} disabled={code.length !== 6} style={{ width: 110 }} />
    </View>
  );
}

function PublicSearch() {
  const c = usePalette();
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term.trim()), term ? 250 : 0);
    return () => clearTimeout(t);
  }, [term]);

  const q = useQuery({
    queryKey: ['leagues', 'search', debounced],
    queryFn: () => api<{ data: PublicLeague[] }>(`/leagues/search?q=${encodeURIComponent(debounced)}`).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  return (
    <View style={styles.gap10}>
      <TextField label="Buscar pelo nome" value={term} onChangeText={setTerm} placeholder="Liga do bairro" clearButtonMode="while-editing" returnKeyType="search" />
      <View accessibilityLiveRegion="polite" style={styles.gap8}>
        {q.isPending ? (
          <Text style={[styles.small, { color: c.subtle }]}>Carregando…</Text>
        ) : !q.data || q.data.length === 0 ? (
          <Text style={[styles.small, { color: c.subtle }]}>
            {debounced ? `Nenhuma liga pública com “${debounced}”.` : 'Ainda não há ligas públicas.'}
          </Text>
        ) : (
          q.data.map((league) => <PublicLeagueRow key={league.slug} league={league} />)
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 20 },
  gap4: { gap: 4 },
  gap8: { gap: 8 },
  gap10: { gap: 10 },
  gap16: { gap: 16 },
  h1: { fontFamily: fonts.display, fontSize: 26 },
  sub: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  codeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  codeInput: { fontFamily: fonts.score, fontSize: 22, letterSpacing: 4, textAlign: 'center' },
});
