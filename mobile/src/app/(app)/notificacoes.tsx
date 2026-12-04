import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/cosmetics/avatar';
import { BallIcon, TrophyIcon } from '@/components/icons';
import { EmptyState, ErrorState, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/fantasy';
import { appHref } from '@/lib/links';
import type { AppNotification } from '@/lib/types';
import { fixed, fonts, hardShadow, usePalette } from '@/theme';

type List = { data: AppNotification[]; meta: { unread: number } };

/** Notificações (web: /notificacoes). Abrir a lista marca tudo como lido; o destaque fica até sair. */
export default function NotificationsScreen() {
  const c = usePalette();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications', 'list'], queryFn: () => api<List>('/notifications') });
  const unread = q.data?.meta.unread ?? 0;

  useEffect(() => {
    if (unread === 0) return;
    api('/notifications/read', { method: 'POST' })
      .then(() => qc.setQueryData(['notifications', 'unread'], 0))
      .catch(() => undefined);
  }, [unread, qc]);

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;

  return (
    <FlatList
      data={q.data.data}
      keyExtractor={(n) => n.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.brand} />}
      ListEmptyComponent={
        <EmptyState title="NADA POR AQUI AINDA">Pedidos de amizade, prêmios liberados e a apuração das rodadas aparecem aqui.</EmptyState>
      }
      renderItem={({ item }) => <Row n={item} />}
    />
  );
}

const kindColor: Record<string, string> = { award: fixed.yellow, round_settled: fixed.lime, lineup_over_budget: fixed.pink };

function Row({ n }: { n: AppNotification }) {
  const c = usePalette();
  const href = appHref(n.url);
  const isUnread = n.read_at === null;
  const d = hardShadow.sm;

  return (
    <Pressable
      disabled={!href}
      onPress={() => href && router.push(href)}
      accessibilityRole={href ? 'button' : undefined}
      accessibilityLabel={`${isUnread ? 'Nova. ' : ''}${n.title}. ${n.body}. ${timeAgo(n.created_at)}`}
      style={isUnread ? { marginRight: d, marginBottom: d } : undefined}>
      {isUnread ? <View style={[styles.shadow, { top: d, left: d, right: -d, bottom: -d, backgroundColor: c.ink }]} /> : null}
      <View style={[styles.row, { backgroundColor: c.panel, borderColor: isUnread ? c.ink : 'transparent', opacity: isUnread ? 1 : 0.75 }]}>
        {n.actor ? (
          <Avatar user={{ ...n.actor, equipped: undefined }} size="sm" />
        ) : (
          <View style={[styles.icon, { backgroundColor: kindColor[n.kind] ?? fixed.cyan, borderColor: c.ink }]}>
            {n.kind === 'award' ? <TrophyIcon color="#0a0a0a" /> : <BallIcon color="#0a0a0a" />}
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.top}>
            <Text style={[styles.title, { color: c.fg }]}>{n.title}</Text>
            <Text style={[styles.time, { color: c.subtle }]}>{timeAgo(n.created_at)}</Text>
          </View>
          <Text style={[styles.text, { color: c.muted }]}>{n.body}</Text>
        </View>
        {isUnread ? <View style={[styles.dot, { backgroundColor: c.live }]} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 48, gap: 10 },
  shadow: { position: 'absolute', borderRadius: 18 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 3, borderRadius: 18, padding: 12 },
  icon: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10 },
  title: { fontFamily: fonts.extrabold, fontSize: 15 },
  time: { fontFamily: fonts.bold, fontSize: 12 },
  text: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 19 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
});
