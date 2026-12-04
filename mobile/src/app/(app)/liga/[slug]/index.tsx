import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { Avatar } from '@/components/cosmetics/avatar';
import { LeagueAction } from '@/components/leagues/league-action';
import { Box } from '@/components/leagues/league-card';
import { Standings, type StandingsQuery } from '@/components/leagues/standings';
import { LeagueCrest } from '@/components/profile/trophy-shelf';
import { Slab } from '@/components/slab';
import { ErrorState, GhostButton, Loading, SectionTitle } from '@/components/ui';
import { api, errorText, WEB_URL } from '@/lib/api';
import { to } from '@/lib/links';
import { competitionLabel, leagueRoleLabel } from '@/lib/labels';
import { useSession } from '@/lib/session';
import type { League, LeagueMember, LeagueRole, Standings as StandingsData } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

/** Página da liga (web: /ligas/[slug]): rankings, convite e membros. */
export default function LeagueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const c = usePalette();
  const qc = useQueryClient();
  const { user: me } = useSession();
  const [query, setQuery] = useState<StandingsQuery>({});
  const path = `/leagues/${encodeURIComponent(slug)}`;

  const league = useQuery({ queryKey: ['league', slug], queryFn: () => api<{ data: League }>(path).then((r) => r.data) });
  const params = new URLSearchParams();
  if (query.board) params.set('board', query.board);
  if (query.period) params.set('period', query.period);
  if (query.round) params.set('round', String(query.round));
  const standings = useQuery({
    queryKey: ['league', slug, 'standings', query],
    queryFn: () => api<StandingsData>(`${path}/standings?${params}`),
    enabled: league.isSuccess,
    placeholderData: keepPreviousData,
    // A parcial no servidor dura 30 s: atualizar mais rápido que isso não muda nada.
    refetchInterval: (q) => (q.state.data?.meta.round?.live ? 30_000 : false),
  });
  const members = useQuery({
    queryKey: ['league', slug, 'members'],
    queryFn: () => api<{ data: LeagueMember[] }>(`${path}/members`).then((r) => r.data),
    enabled: league.isSuccess && !league.data.is_global,
  });

  if (league.isPending) return <Loading />;
  if (league.isError) return <ErrorState error={league.error} onRetry={() => void league.refetch()} />;

  const l = league.data;
  const refreshAll = () => void qc.invalidateQueries({ queryKey: ['league', slug] });
  const afterLeave = () => {
    void qc.invalidateQueries({ queryKey: ['leagues'] });
    void qc.removeQueries({ queryKey: ['league', slug] });
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Liga' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={league.isRefetching} onRefresh={refreshAll} tintColor={c.brand} />}>
        <View style={styles.head}>
          <LeagueCrest name={l.name} color={l.color} width={78} height={86} />
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[styles.h1, { color: c.fg }]}>{l.name.toUpperCase()}</Text>
            <Text style={[styles.meta, { color: c.muted }]}>
              {l.is_global
                ? `Pública · ${l.members_count.toLocaleString('pt-BR')} jogadores`
                : `${l.privacy === 'PRIVATE' ? 'Privada' : 'Pública'} · ${l.members_count} de ${l.max_members} membros`}
              {' · '}
              {l.competitions.map((x) => competitionLabel[x]).join(' + ')}
              {l.role && !l.is_global ? ` · você é ${leagueRoleLabel[l.role].toLowerCase()}` : ''}
            </Text>
          </View>
        </View>
        {l.description ? <Text style={[styles.body, { color: c.muted }]}>{l.description}</Text> : null}

        {l.can.join || l.can.update ? (
          <View style={styles.actions}>
            {l.can.join ? (
              <View style={{ flex: 1 }}>
                <LeagueAction slug={l.slug} action="join" label="Entrar na liga" onDone={refreshAll} />
              </View>
            ) : null}
            {l.can.update ? <GhostButton label="Editar" onPress={() => router.push(to.leagueEdit(l.slug))} /> : null}
          </View>
        ) : null}

        {l.finished_at ? (
          <Slab color={fixed.yellow} radius={24} faceStyle={styles.finished}>
            <Text style={styles.finishedTitle}>TEMPORADA ENCERRADA</Text>
            <Text style={styles.finishedText}>
              O ranking final está congelado. O pódio de cada ranking virou troféu no perfil; campeão em liga de 5+ membros leva o título Campeão da
              Liga, e o top 3 em liga de 10+, a moldura Pódio da Temporada.
            </Text>
          </Slab>
        ) : null}

        {standings.data ? (
          <View style={standings.isPlaceholderData && { opacity: 0.5 }}>
            <Standings standings={standings.data} onChange={setQuery} />
          </View>
        ) : standings.isError ? (
          <Text style={[styles.body, { color: c.danger }]}>{standings.error.message}</Text>
        ) : (
          <Loading />
        )}

        {l.invite_code ? (
          <Box title="CONVIDAR">
            <Text style={[styles.small, { color: c.muted }]}>Mande o link ou o código para quem você quer na liga.</Text>
            <InvitePanel slug={l.slug} name={l.name} code={l.invite_code} canRegenerate={l.can.moderate} />
          </Box>
        ) : null}

        {members.data ? (
          <View style={styles.gap10}>
            <SectionTitle>
              MEMBROS <Text style={{ color: c.subtle }}>{members.data.length}</Text>
            </SectionTitle>
            {members.data.map((m) => {
              const isOwner = m.league_role === 'OWNER';
              const isMe = m.id === me?.id;
              const canRemove = l.can.moderate && !isOwner && !isMe && (l.role === 'OWNER' || m.league_role === 'MEMBER');
              return (
                <View key={m.id} style={[styles.member, { backgroundColor: c.panel }]}>
                  <Pressable
                    onPress={() => m.handle && router.push(to.user(m.handle))}
                    style={styles.memberWho}
                    accessibilityRole="link">
                    <Avatar user={m} size="xs" />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.memberName, { color: c.fg }]} numberOfLines={1}>
                        {m.name}
                        {isMe ? <Text style={{ color: c.good }}> (você)</Text> : null}
                      </Text>
                      <Text style={[styles.small, { color: c.muted }]}>{leagueRoleLabel[m.league_role]}</Text>
                    </View>
                  </Pressable>
                  {!isOwner && !isMe && (l.can.change_roles || canRemove) ? (
                    <MemberMenu slug={l.slug} member={m} canChangeRole={l.can.change_roles} canRemove={canRemove} onDone={refreshAll} />
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {l.can.leave ? (
          <LeagueAction
            slug={l.slug}
            action="leave"
            label="Sair da liga"
            variant="secondary"
            confirm={[`Sair da ${l.name}?`, 'Para voltar, vai precisar do código.']}
            onDone={afterLeave}
          />
        ) : null}
        {l.finished_at && l.can.delete ? (
          <LeagueAction
            slug={l.slug}
            action="delete"
            label="Excluir liga"
            variant="danger"
            confirm={[`Excluir a ${l.name}?`, 'Os troféus continuam no perfil de cada um.']}
            onDone={afterLeave}
          />
        ) : null}
      </ScrollView>
    </>
  );
}

/** Código e link de convite: copiar o código, compartilhar o link e (dono e admins) gerar outro. */
function InvitePanel({ slug, name, code: initial, canRegenerate }: { slug: string; name: string; code: string; canRegenerate: boolean }) {
  const c = usePalette();
  const [code, setCode] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = `${WEB_URL}/ligas/convite/${code}`;

  async function copy() {
    await Clipboard.setStringAsync(code);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function regenerate() {
    Alert.alert('Gerar um código novo?', 'O atual e o link antigo param de funcionar.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Gerar',
        style: 'destructive',
        onPress: async () => {
          setPending(true);
          setError(null);
          try {
            const { data } = await api<{ data: { invite_code: string } }>(`/leagues/${slug}/invite-code`, { method: 'POST' });
            setCode(data.invite_code);
          } catch (e) {
            setError(errorText(e));
          } finally {
            setPending(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.gap10}>
      <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel={`Código ${code.split('').join(' ')}. Toque para copiar`}>
        <Text style={[styles.code, { backgroundColor: '#0a0a0a', borderColor: c.ink, color: fixed.lime }]}>{code}</Text>
      </Pressable>
      <View style={styles.actions}>
        <GhostButton label={copied ? 'Copiado!' : 'Copiar código'} onPress={copy} />
        {WEB_URL ? (
          <View style={{ flex: 1 }}>
            <BrandButton
              label="Compartilhar"
              size="md"
              onPress={() => void Share.share({ message: `Bora pra ${name} no ClutchCall: ${link}`, url: link })}
            />
          </View>
        ) : null}
      </View>
      {canRegenerate ? (
        <Pressable onPress={regenerate} disabled={pending} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.small, { color: c.muted, fontFamily: fonts.extrabold }]}>{pending ? 'Gerando…' : 'Gerar código novo'}</Text>
        </Pressable>
      ) : null}
      {error ? <Text style={[styles.small, { color: c.danger, fontFamily: fonts.bold }]}>{error}</Text> : null}
    </View>
  );
}

/** Trocar o papel de um membro (só o dono) e remover (dono e admins), num menu nativo. */
function MemberMenu({
  slug,
  member,
  canChangeRole,
  canRemove,
  onDone,
}: {
  slug: string;
  member: LeagueMember;
  canChangeRole: boolean;
  canRemove: boolean;
  onDone: () => void;
}) {
  const c = usePalette();
  const [pending, setPending] = useState(false);
  const url = `/leagues/${slug}/members/${member.handle}`;

  async function run(call: () => Promise<unknown>) {
    setPending(true);
    try {
      await call();
      onDone();
    } catch (e) {
      Alert.alert('Não deu certo', errorText(e, 'role'));
    } finally {
      setPending(false);
    }
  }

  const changeRole = (role: LeagueRole) => {
    if (role === 'OWNER') {
      Alert.alert(`Passar a liga para ${member.name}?`, 'Você vira admin.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Passar', style: 'destructive', onPress: () => void run(() => api(url, { method: 'PATCH', body: { role } })) },
      ]);
    } else {
      void run(() => api(url, { method: 'PATCH', body: { role } }));
    }
  };
  const remove = () =>
    Alert.alert(`Tirar ${member.name} da liga?`, undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => void run(() => api(url, { method: 'DELETE' })) },
    ]);

  const options: { label: string; run: () => void; destructive?: boolean }[] = [];
  if (canChangeRole) {
    if (member.league_role !== 'ADMIN') options.push({ label: 'Tornar admin', run: () => changeRole('ADMIN') });
    if (member.league_role !== 'MEMBER') options.push({ label: 'Tornar membro', run: () => changeRole('MEMBER') });
    options.push({ label: 'Passar a liga', run: () => changeRole('OWNER') });
  }
  if (canRemove) options.push({ label: 'Remover da liga', run: remove, destructive: true });

  const open = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: member.name,
          options: [...options.map((o) => o.label), 'Cancelar'],
          cancelButtonIndex: options.length,
          destructiveButtonIndex: options.findIndex((o) => o.destructive),
        },
        (i) => options[i]?.run(),
      );
    } else {
      Alert.alert(member.name, undefined, [
        ...options.map((o) => ({ text: o.label, onPress: o.run, style: o.destructive ? ('destructive' as const) : ('default' as const) })),
        { text: 'Cancelar', style: 'cancel' as const },
      ]);
    }
  };

  return (
    <Pressable
      onPress={open}
      disabled={pending}
      accessibilityRole="button"
      accessibilityLabel={`Opções de ${member.name}`}
      hitSlop={8}
      style={[styles.more, { backgroundColor: c.surface, opacity: pending ? 0.5 : 1 }]}>
      <Text style={{ fontFamily: fonts.extrabold, fontSize: 16, color: c.fg }}>•••</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 20 },
  gap6: { gap: 6 },
  gap10: { gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  h1: { fontFamily: fonts.display, fontSize: 24 },
  meta: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  finished: { padding: 18, gap: 6 },
  finishedTitle: { fontFamily: fonts.display, fontSize: 19, color: '#0a0a0a' },
  finishedText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: '#0a0a0a' },
  code: {
    alignSelf: 'flex-start',
    fontFamily: fonts.score,
    fontSize: 32,
    letterSpacing: 8,
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  member: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, padding: 10 },
  memberWho: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberName: { fontFamily: fonts.extrabold, fontSize: 14 },
  more: { width: 40, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
