import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandButton } from '@/components/brand-button';
import { Avatar } from '@/components/cosmetics/avatar';
import { ProfileBanner } from '@/components/cosmetics/banner';
import { CosmeticCard, EquipButton, LockedMissionCard } from '@/components/cosmetics/cosmetic-card';
import { TitleBadge } from '@/components/cosmetics/title-badge';
import { BellIcon, GearIcon } from '@/components/icons';
import { LeagueCard } from '@/components/leagues/league-card';
import { AvatarControl } from '@/components/profile/avatar-control';
import { AddFriendForm, FriendButton, RemoveFriendButton, RequestActions, UserRow } from '@/components/profile/friend-actions';
import { TrophyShelf } from '@/components/profile/trophy-shelf';
import { Slab } from '@/components/slab';
import { EmptyState } from '@/components/ui';
import { api } from '@/lib/api';
import { to } from '@/lib/links';
import { cosmeticSlots, formatDay, formatMonthYear, formatRate, marginLabel, modeLabel, slotHint, slotLabel, tierColor, tierLabel } from '@/lib/labels';
import { useSession } from '@/lib/session';
import type {
  AccuracyMode,
  Cosmetic,
  FriendRequests,
  LockedMission,
  Paginated,
  Profile,
  ProfileLeague,
  ShotCallHistory,
  User,
} from '@/lib/types';
import { fixed, fonts, usePalette, type Palette } from '@/theme';

const BANNER = 150;
const MODES = Object.keys(modeLabel) as AccuracyMode[];

type Tab = 'palpites' | 'premios' | 'ligas' | 'amigos';
const tabs: { key: Tab; label: string; count: keyof Profile['counts'] }[] = [
  { key: 'palpites', label: 'Palpites', count: 'shot_calls' },
  { key: 'premios', label: 'Prêmios', count: 'awards' },
  { key: 'ligas', label: 'Ligas', count: 'leagues' },
  { key: 'amigos', label: 'Amigos', count: 'friends' },
];

const modeAccent = (c: Palette): Record<AccuracyMode, string> => ({ GAME: c.brand, WEEK: c.leagues, SEASON: c.fantasy, BRACKET: c.good });

/**
 * Perfil (web: /u/[handle] e abas): banner, moldura, título, nível, troféus e as abas Palpites,
 * Prêmios, Ligas e Amigos. No próprio, troca de foto, sininho, configurações e a coleção para usar.
 */
export function ProfileView({
  handle,
  initial,
  underHeader = false,
}: {
  handle: string;
  initial?: User;
  /** Na aba Perfil o cabeçalho do app (com sino e engrenagem) fica por cima: o banner começa embaixo dele. */
  underHeader?: boolean;
}) {
  const c = usePalette();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const top = underHeader ? 0 : insets.top;
  const { user: me } = useSession();
  const [tab, setTab] = useState<Tab>('palpites');
  const enc = encodeURIComponent(handle);

  const profile = useQuery({ queryKey: ['profile', handle], queryFn: () => api<{ data: Profile }>(`/users/${enc}`).then((r) => r.data) });
  const own = profile.data ? profile.data.friendship === 'SELF' : me?.handle === handle;

  // Enquanto o perfil carrega, mostra o que já se sabe (no próprio, o usuário do login).
  const p: Pick<Profile, 'name' | 'avatar_url' | 'equipped'> & Partial<Profile> =
    profile.data ?? initial ?? (own && me ? me : { name: `@${handle}`, avatar_url: null, equipped: undefined });
  const tier = p.accuracy?.GAME?.tier;

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: underHeader ? 32 : insets.bottom + 40 }}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={profile.isRefetching}
          onRefresh={() => void qc.invalidateQueries({ queryKey: ['profile', handle] })}
          tintColor={c.brand}
          progressViewOffset={top}
        />
      }>
      <View style={{ borderBottomWidth: 3, borderColor: c.ink }}>
        <ProfileBanner item={p.equipped?.banner} height={BANNER + top} />
        {own && !underHeader ? <OwnActions top={top + 8} /> : null}
      </View>

      <View style={styles.header}>
        <View style={styles.avatarRow}>
          <View>
            <View style={[styles.avatarRing, { backgroundColor: c.ground }]}>
              <Avatar user={p} size="lg" />
            </View>
            {own ? (
              <View style={styles.camera}>
                <AvatarControl hasImage={!!p.avatar_url} />
              </View>
            ) : null}
          </View>
          {tier ? (
            <View style={[styles.tier, { backgroundColor: tierColor[tier], borderColor: c.ink }]}>
              <Text style={styles.tierLabel}>{tierLabel[tier].toUpperCase()}</Text>
              {p.accuracy?.GAME?.rate != null ? <Text style={styles.tierRate}>{formatRate(p.accuracy.GAME.rate)}</Text> : null}
            </View>
          ) : null}
        </View>

        <Text style={[styles.name, { color: c.fg }]} accessibilityRole="header">
          {p.name.toUpperCase()}
        </Text>
        <View style={styles.handleRow}>
          {p.handle ? <Text style={[styles.handle, { color: c.link }]}>@{p.handle}</Text> : null}
          {p.equipped?.title ? <TitleBadge title={p.equipped.title} /> : null}
        </View>
        {p.member_since ? <Text style={[styles.since, { color: c.subtle }]}>Na quadra desde {formatMonthYear(p.member_since)}</Text> : null}

        {profile.data && !own && profile.data.handle ? (
          <View style={styles.friend}>
            <FriendButton handle={profile.data.handle} status={profile.data.friendship} />
          </View>
        ) : null}
      </View>

      {profile.isPending ? <ActivityIndicator color={c.brand} style={styles.loading} /> : null}
      {profile.isError ? <Text style={[styles.error, { color: c.danger }]}>{profile.error.message}</Text> : null}

      {p.trophies && p.trophies.length > 0 ? (
        <View style={styles.block}>
          <TrophyShelf trophies={p.trophies} />
        </View>
      ) : null}

      {p.counts ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.block}>
            {tabs.map((t) => {
              const active = t.key === tab;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.tab,
                    active ? { backgroundColor: fixed.lime, borderColor: c.ink } : { backgroundColor: c.panel, borderColor: c.surface },
                  ]}>
                  <Text style={[styles.tabLabel, { color: active ? '#0a0a0a' : c.fg }]}>{t.label}</Text>
                  <Text style={[styles.tabCount, { color: active ? '#0a0a0a' : c.subtle }]}>{p.counts![t.count]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.block, styles.pad]}>
            {tab === 'palpites' ? <CallsTab handle={handle} profile={p} own={own} /> : null}
            {tab === 'premios' ? <AwardsTab handle={handle} who={p} own={own} isAdmin={me?.role === 'admin'} /> : null}
            {tab === 'ligas' ? <LeaguesTab handle={handle} own={own} /> : null}
            {tab === 'amigos' ? <FriendsTab handle={handle} name={p.name} own={own} /> : null}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

/** Sininho com a contagem e a engrenagem, sobre o banner do próprio perfil. */
function OwnActions({ top }: { top: number }) {
  const unread = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => api<{ data: { count: number } }>('/notifications/unread-count').then((r) => r.data.count),
    refetchInterval: 60_000,
  });
  const count = unread.data ?? 0;
  return (
    <View style={[styles.ownActions, { top }]}>
      <RoundButton
        label={count === 0 ? 'Notificações' : `Notificações: ${count} não ${count === 1 ? 'lida' : 'lidas'}`}
        onPress={() => router.push('/notificacoes')}>
        <BellIcon color="#f6f4ee" size={22} />
        {count > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
          </View>
        ) : null}
      </RoundButton>
      <RoundButton label="Configurações" onPress={() => router.push('/configuracoes')}>
        <GearIcon color="#f6f4ee" size={22} />
      </RoundButton>
    </View>
  );
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={styles.round}>
      {children}
    </Pressable>
  );
}

function TabHeading({ title, right }: { title: string; right?: ReactNode }) {
  const c = usePalette();
  return (
    <View style={styles.tabHead}>
      <Text style={[styles.h2, { color: c.fg }]} accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

function TabLoading() {
  const c = usePalette();
  return <ActivityIndicator color={c.brand} style={styles.loading} />;
}

/* ───────────── Palpites: taxa de acerto e histórico ───────────── */

function CallsTab({ handle, profile: p, own }: { handle: string; profile: Partial<Profile>; own: boolean }) {
  const c = usePalette();
  const calls = useInfiniteQuery({
    queryKey: ['profile', handle, 'shot-calls'],
    queryFn: ({ pageParam }) => api<Paginated<ShotCallHistory>>(`/users/${encodeURIComponent(handle)}/shot-calls?page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
  const history = calls.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <View style={styles.gap28}>
      {p.accuracy ? (
        <View style={styles.gap14}>
          <TabHeading title="TAXA DE ACERTO" />
          <View style={styles.grid}>
            {MODES.map((mode, i) => {
              const acc = p.accuracy?.[mode];
              return (
                <Slab key={mode} depth="sm" radius={18} tilt={i % 2 ? 1 : -1} style={styles.cell}>
                  <View style={[styles.stripe, { backgroundColor: modeAccent(c)[mode] }]} />
                  <View style={styles.cellBody}>
                    <Text style={[styles.cellLabel, { color: c.muted }]}>{modeLabel[mode]}</Text>
                    <Text style={[styles.rate, { color: c.fg }]}>{acc?.rate != null ? formatRate(acc.rate) : '—'}</Text>
                    {acc?.tier ? (
                      <View style={[styles.cellTier, { backgroundColor: tierColor[acc.tier], borderColor: c.ink }]}>
                        <Text style={styles.cellTierText}>{tierLabel[acc.tier].toUpperCase()}</Text>
                      </View>
                    ) : (
                      <Text style={[styles.counted, { color: c.subtle }]}>{acc ? `${acc.counted} contados` : 'Sem palpites apurados'}</Text>
                    )}
                  </View>
                </Slab>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.gap14}>
        <TabHeading title="HISTÓRICO" />
        {calls.isPending ? (
          <TabLoading />
        ) : history.length === 0 ? (
          <EmptyState title="NENHUM PALPITE AINDA">
            {own
              ? 'Seus shot calls de jogo aparecem aqui: vencedor, margem e MVP, com o resultado depois do apito final.'
              : 'Os shot calls aparecem aqui depois que o jogo começa.'}
          </EmptyState>
        ) : (
          <View style={styles.gap12}>
            {history.map((call) => (
              <ShotCallRow key={call.id} call={call} />
            ))}
          </View>
        )}
        {calls.hasNextPage ? (
          <BrandButton label="Mais antigos" variant="secondary" onPress={() => void calls.fetchNextPage()} loading={calls.isFetchingNextPage} />
        ) : null}
      </View>
    </View>
  );
}

function Chip({ children }: { children: string }) {
  const c = usePalette();
  return (
    <View style={[styles.chip, { backgroundColor: c.surface }]}>
      <Text style={[styles.chipText, { color: c.fg }]}>{children}</Text>
    </View>
  );
}

function ShotCallRow({ call }: { call: ShotCallHistory }) {
  const c = usePalette();
  const { game, pick } = call;
  const started = game.status !== 'SCHEDULED';
  const result =
    call.status === 'SETTLED'
      ? { text: `${call.correct} de 3 · +${call.points} pts`, bg: fixed.lime, fg: '#0a0a0a' }
      : call.status === 'VOID'
        ? { text: 'Anulado', bg: c.surface, fg: c.muted }
        : started
          ? { text: 'Em jogo', bg: c.live, fg: '#ffffff' }
          : { text: 'Aberto', bg: 'transparent', fg: c.muted };

  return (
    <Pressable onPress={() => router.push(to.game(game.id))} accessibilityRole="button">
      <Slab depth="sm" radius={18} faceStyle={styles.call}>
        <View style={styles.callTop}>
          <Text style={[styles.callDay, { color: c.subtle }]}>{formatDay(game.start_time)}</Text>
          <Text style={[styles.matchup, { color: c.fg }]}>
            {game.away.tricode}
            {started ? <Text style={styles.score}> {game.away.score}</Text> : null}
            <Text style={{ color: c.subtle }}> @ </Text>
            {game.home.tricode}
            {started ? <Text style={styles.score}> {game.home.score}</Text> : null}
          </Text>
          <View style={[styles.result, { backgroundColor: result.bg, borderColor: result.bg === 'transparent' ? c.surface : result.bg }]}>
            <Text style={[styles.resultText, { color: result.fg }]}>{result.text}</Text>
          </View>
        </View>
        <View style={styles.chips}>
          {pick.winner ? <Chip>{`${pick.winner} vence`}</Chip> : null}
          <Chip>{marginLabel[pick.margin_band] ?? pick.margin_band}</Chip>
          {pick.mvp ? <Chip>{`MVP: ${pick.mvp}`}</Chip> : null}
        </View>
      </Slab>
    </Pressable>
  );
}

/* ───────────── Prêmios: coleção (próprio) ou vitrine (outros) ───────────── */

function AwardsTab({ handle, who, own, isAdmin }: { handle: string; who: Pick<User, 'name' | 'avatar_url'>; own: boolean; isAdmin: boolean }) {
  const c = usePalette();
  const mine = useQuery({
    queryKey: ['awards', 'mine'],
    queryFn: () => api<{ data: Cosmetic[]; meta: { locked: LockedMission[] } }>('/me/cosmetics'),
    enabled: own,
  });
  const theirs = useQuery({
    queryKey: ['awards', handle],
    queryFn: () => api<{ data: Cosmetic[]; meta: { collection_total: number } }>(`/users/${encodeURIComponent(handle)}/awards`),
    enabled: !own,
  });

  if (!own) {
    if (!theirs.data) return <TabLoading />;
    const awards = theirs.data;
    return (
      <View style={styles.gap14}>
        <TabHeading
          title="PRÊMIOS"
          right={
            <Text style={[styles.meta, { color: c.muted }]}>
              {awards.data.length} de {awards.meta.collection_total} da coleção
            </Text>
          }
        />
        {awards.data.length === 0 ? (
          <EmptyState title="NENHUM PRÊMIO AINDA">Os prêmios conquistados aparecem aqui.</EmptyState>
        ) : (
          awards.data.map((award) => <CosmeticCard key={award.key} cosmetic={award} who={who} />)
        )}
      </View>
    );
  }

  if (!mine.data) return <TabLoading />;
  const { data: collection, meta } = mine.data;

  return (
    <View style={styles.gap28}>
      <View style={styles.gap4}>
        <TabHeading title="MEUS PRÊMIOS" />
        <Text style={[styles.meta, { color: c.muted }]}>
          {isAdmin
            ? 'Como admin, você pode usar qualquer prêmio do catálogo.'
            : 'Escolha um de cada tipo para usar no seu perfil. Os raros saem de missões secretas: siga a dica.'}
        </Text>
      </View>
      {cosmeticSlots.map((slot) => {
        const items = collection.filter((x) => x.slot === slot);
        const locked = meta.locked.filter((m) => m.slot === slot);
        const inUse = items.find((x) => x.equipped);
        return (
          <View key={slot} style={styles.gap12}>
            <View style={styles.tabHead}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.h3, { color: c.fg }]}>{slotLabel[slot].toUpperCase()}</Text>
                <Text style={[styles.small, { color: c.subtle }]}>{slotHint[slot]}</Text>
              </View>
              {inUse ? <EquipButton slot={slot} cosmeticKey={null} label="Não usar" /> : null}
            </View>
            {items.length === 0 && locked.length === 0 ? (
              <EmptyState title="NADA AQUI AINDA">Continue jogando para liberar prêmios deste tipo.</EmptyState>
            ) : (
              <>
                {items.map((item) => (
                  <CosmeticCard key={item.key} cosmetic={item} who={who} note={isAdmin && !item.owned ? 'Acesso de admin' : undefined}>
                    {!item.equipped ? <EquipButton slot={slot} cosmeticKey={item.key} label="Usar" /> : null}
                  </CosmeticCard>
                ))}
                {locked.map((mission) => (
                  <LockedMissionCard key={mission.id} mission={mission} />
                ))}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

/* ───────────── Ligas ───────────── */

function LeaguesTab({ handle, own }: { handle: string; own: boolean }) {
  const c = usePalette();
  const q = useQuery({
    queryKey: ['profile', handle, 'leagues'],
    queryFn: () => api<{ data: ProfileLeague[] }>(`/users/${encodeURIComponent(handle)}/leagues`).then((r) => r.data),
  });
  return (
    <View style={styles.gap14}>
      <TabHeading
        title="LIGAS"
        right={
          own ? (
            <Pressable onPress={() => router.navigate('/ligas')} hitSlop={8}>
              <Text style={[styles.link, { color: c.link }]}>Gerenciar ligas</Text>
            </Pressable>
          ) : null
        }
      />
      {!q.data ? (
        <TabLoading />
      ) : q.data.length === 0 ? (
        <EmptyState title="NENHUMA LIGA VISÍVEL">
          {own ? 'Você ainda não entrou em nenhuma liga.' : 'As ligas privadas só aparecem para quem também participa.'}
        </EmptyState>
      ) : (
        <View style={styles.gap16}>
          {q.data.map((league) => (
            <LeagueCard key={league.slug} league={league} />
          ))}
        </View>
      )}
    </View>
  );
}

/* ───────────── Amigos ───────────── */

function FriendsTab({ handle, name, own }: { handle: string; name: string; own: boolean }) {
  const c = usePalette();
  const friends = useQuery({
    queryKey: ['friends', handle],
    queryFn: () => api<{ data: User[] }>(`/users/${encodeURIComponent(handle)}/friends`).then((r) => r.data),
  });
  const requests = useQuery({
    queryKey: ['friends', 'requests'],
    queryFn: () => api<{ data: FriendRequests }>('/friends/requests').then((r) => r.data),
    enabled: own,
  });
  const pending = requests.data && (requests.data.received.length > 0 || requests.data.sent.length > 0);

  return (
    <View style={styles.gap28}>
      {own ? (
        <Slab radius={22} faceStyle={styles.box}>
          <AddFriendForm />
        </Slab>
      ) : null}

      {own && pending ? (
        <View style={styles.gap10}>
          <TabHeading title="PEDIDOS" />
          {requests.data!.received.map((u) => (
            <UserRow key={u.id} user={u} note="quer ser seu amigo">
              <RequestActions handle={u.handle!} kind="received" />
            </UserRow>
          ))}
          {requests.data!.sent.map((u) => (
            <UserRow key={u.id} user={u} note="aguardando">
              <RequestActions handle={u.handle!} kind="sent" />
            </UserRow>
          ))}
        </View>
      ) : null}

      <View style={styles.gap10}>
        <TabHeading title="AMIGOS" />
        {!friends.data ? (
          <TabLoading />
        ) : friends.data.length === 0 ? (
          <EmptyState title="NINGUÉM NA QUADRA AINDA">
            {own ? 'Adicione a galera pelo @ para comparar palpites e chamar para sua liga.' : `${name} ainda não adicionou amigos.`}
          </EmptyState>
        ) : (
          friends.data.map((f) => (
            <UserRow key={f.id} user={f}>
              {own && f.handle ? <RemoveFriendButton handle={f.handle} name={f.name} /> : null}
            </UserRow>
          ))
        )}
        {friends.isError ? <Text style={[styles.small, { color: c.danger }]}>{friends.error.message}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gap4: { gap: 4 },
  gap10: { gap: 10 },
  gap12: { gap: 12 },
  gap14: { gap: 14 },
  gap16: { gap: 16 },
  gap28: { gap: 28 },
  ownActions: { position: 'absolute', right: 14, flexDirection: 'row', gap: 10 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(10,10,10,0.6)',
    borderWidth: 2,
    borderColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: '#ff3d7f',
    borderWidth: 2,
    borderColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 11, color: '#ffffff' },
  header: { paddingHorizontal: 20, marginTop: -48, gap: 6 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  avatarRing: { padding: 4, borderRadius: 60 },
  camera: { position: 'absolute', right: -4, bottom: 2 },
  tier: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 6,
    transform: [{ rotate: '3deg' }],
  },
  tierLabel: { fontFamily: fonts.display, fontSize: 13, color: '#0a0a0a' },
  tierRate: { fontFamily: fonts.score, fontSize: 18, color: '#0a0a0a' },
  name: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, marginTop: 6 },
  handleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  handle: { fontFamily: fonts.extrabold, fontSize: 16 },
  since: { fontFamily: fonts.semibold, fontSize: 13 },
  friend: { marginTop: 12 },
  loading: { marginTop: 24 },
  error: { fontFamily: fonts.bold, paddingHorizontal: 20, marginTop: 16 },
  block: { marginTop: 28 },
  pad: { paddingHorizontal: 20 },
  tabs: { paddingHorizontal: 20, gap: 8 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, borderWidth: 2, borderRadius: 999, paddingHorizontal: 16 },
  tabLabel: { fontFamily: fonts.extrabold, fontSize: 14 },
  tabCount: { fontFamily: fonts.score, fontSize: 16 },
  tabHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  h2: { fontFamily: fonts.display, fontSize: 20 },
  h3: { fontFamily: fonts.display, fontSize: 17 },
  meta: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  link: { fontFamily: fonts.extrabold, fontSize: 14 },
  box: { padding: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  cell: { width: '47%' },
  stripe: { height: 6 },
  cellBody: { padding: 14, gap: 4 },
  cellLabel: { fontFamily: fonts.bold, fontSize: 13 },
  rate: { fontFamily: fonts.score, fontSize: 38, lineHeight: 44 },
  cellTier: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  cellTierText: { fontFamily: fonts.display, fontSize: 11, color: '#0a0a0a' },
  counted: { fontFamily: fonts.sans, fontSize: 12 },
  call: { padding: 14, gap: 10 },
  callTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  callDay: { fontFamily: fonts.bold, fontSize: 12, width: 44 },
  matchup: { flex: 1, fontFamily: fonts.display, fontSize: 16 },
  score: { fontFamily: fonts.score, fontSize: 18 },
  result: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  resultText: { fontFamily: fonts.extrabold, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontFamily: fonts.bold, fontSize: 12 },
});
