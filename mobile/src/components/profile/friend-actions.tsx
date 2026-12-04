import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { Avatar } from '@/components/cosmetics/avatar';
import { TextField } from '@/components/text-field';
import { GhostButton } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { to } from '@/lib/links';
import type { Friendship, FriendSearchResult, User } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Depois de mexer numa amizade: perfil, listas de amigos e pedidos mudam. */
function useFriendRefresh() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['profile'] });
    void qc.invalidateQueries({ queryKey: ['friends'] });
  };
}

/** Ação de amizade no perfil de outra pessoa (FriendButton do web), conforme a relação atual. */
export function FriendButton({ handle, status }: { handle: string; status: Friendship }) {
  const c = usePalette();
  const refresh = useFriendRefresh();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
      refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(false);
    }
  }

  const add = () => run(() => api('/friends', { body: { handle } }));
  const accept = () => run(() => api(`/friends/${handle}/accept`, { method: 'POST' }));
  const remove = () => run(() => api(`/friends/${handle}`, { method: 'DELETE' }));

  return (
    <View style={styles.gap6}>
      <View style={styles.row}>
        {status === 'NONE' ? <BrandButton label="Adicionar amigo" size="md" onPress={add} loading={pending} style={styles.grow} /> : null}
        {status === 'SENT' ? <BrandButton label="Pedido enviado · cancelar" variant="secondary" size="md" onPress={remove} loading={pending} style={styles.grow} /> : null}
        {status === 'RECEIVED' ? (
          <>
            <BrandButton label="Aceitar pedido" size="md" onPress={accept} loading={pending} style={styles.grow} />
            <GhostButton label="Recusar" onPress={remove} disabled={pending} />
          </>
        ) : null}
        {status === 'FRIENDS' ? (
          <BrandButton
            label="Amigos · desfazer"
            variant="secondary"
            size="md"
            loading={pending}
            style={styles.grow}
            onPress={() =>
              Alert.alert('Desfazer a amizade?', undefined, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Desfazer', style: 'destructive', onPress: () => void remove() },
              ])
            }
          />
        ) : null}
      </View>
      {error ? <Text style={[styles.error, { color: c.danger }]}>{error}</Text> : null}
    </View>
  );
}

/** Adicionar amigo pelo @ (AddFriendForm do web): sugere enquanto digita, com a ação de cada um. */
export function AddFriendForm() {
  const c = usePalette();
  const refresh = useFriendRefresh();
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const query = term.trim().replace(/^@+/, '');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const search = useQuery({
    queryKey: ['friends', 'search', debounced],
    queryFn: () => api<{ data: FriendSearchResult[] }>(`/friends/search?q=${encodeURIComponent(debounced)}`).then((r) => r.data),
    enabled: debounced.length >= 2,
  });
  const results = query.length >= 2 ? (search.data ?? []) : [];

  async function submit() {
    if (!query) return;
    setPending(true);
    setMessage(null);
    try {
      const { data } = await api<{ data: { status: Friendship } }>('/friends', { body: { handle: query } });
      setMessage({ ok: true, text: data.status === 'FRIENDS' ? 'Agora vocês são amigos!' : 'Pedido enviado.' });
      refresh();
    } catch (e) {
      setMessage({ ok: false, text: errorText(e, 'handle') });
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.gap10}>
      <View style={styles.formRow}>
        <View style={styles.grow}>
          <TextField
            label="Adicionar amigo pelo @"
            value={term}
            onChangeText={(t) => {
              setTerm(t);
              setMessage(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="@crava_tudo"
            returnKeyType="send"
            onSubmitEditing={() => void submit()}
          />
        </View>
        <BrandButton label="Adicionar" size="md" onPress={submit} loading={pending} disabled={!query} style={styles.addBtn} />
      </View>
      {message ? <Text style={[styles.error, { color: message.ok ? c.good : c.danger }]}>{message.text}</Text> : null}
      <View accessibilityLiveRegion="polite" style={styles.gap8}>
        {query.length >= 2 && search.isSuccess && results.length === 0 ? (
          <Text style={[styles.small, { color: c.subtle }]}>Ninguém com @ começando por “{query}”.</Text>
        ) : null}
        {results.map((user) => (
          <UserRow key={user.id} user={user}>
            <ResultAction user={user} />
          </UserRow>
        ))}
      </View>
    </View>
  );
}

function ResultAction({ user }: { user: FriendSearchResult }) {
  const c = usePalette();
  const refresh = useFriendRefresh();
  const [pending, setPending] = useState(false);
  const handle = user.handle!;

  async function run(call: () => Promise<unknown>) {
    setPending(true);
    try {
      await call();
      refresh();
    } catch (e) {
      Alert.alert('Não deu certo', errorText(e));
    } finally {
      setPending(false);
    }
  }

  switch (user.friendship) {
    case 'NONE':
      return <SmallButton label="Adicionar" primary disabled={pending} onPress={() => run(() => api('/friends', { body: { handle } }))} />;
    case 'SENT':
      return <SmallButton label="Enviado · cancelar" disabled={pending} onPress={() => run(() => api(`/friends/${handle}`, { method: 'DELETE' }))} />;
    case 'RECEIVED':
      return <SmallButton label="Aceitar" primary disabled={pending} onPress={() => run(() => api(`/friends/${handle}/accept`, { method: 'POST' }))} />;
    case 'FRIENDS':
      return <Text style={{ fontFamily: fonts.extrabold, fontSize: 13, color: c.good }}>Amigos</Text>;
    default:
      return null;
  }
}

/** Aceitar/recusar um pedido recebido, ou cancelar um enviado. */
export function RequestActions({ handle, kind }: { handle: string; kind: 'received' | 'sent' }) {
  const refresh = useFriendRefresh();
  const [pending, setPending] = useState(false);

  async function run(path: string, method: string) {
    setPending(true);
    try {
      await api(path, { method });
      refresh();
    } finally {
      setPending(false);
    }
  }

  if (kind === 'sent') return <SmallButton label="Cancelar" disabled={pending} onPress={() => run(`/friends/${handle}`, 'DELETE')} />;
  return (
    <View style={styles.row}>
      <SmallButton label="Aceitar" primary disabled={pending} onPress={() => run(`/friends/${handle}/accept`, 'POST')} />
      <SmallButton label="Recusar" disabled={pending} onPress={() => run(`/friends/${handle}`, 'DELETE')} />
    </View>
  );
}

/** Desfazer amizade direto da lista (só no próprio perfil). */
export function RemoveFriendButton({ handle, name }: { handle: string; name: string }) {
  const refresh = useFriendRefresh();
  const [pending, setPending] = useState(false);
  const remove = () =>
    Alert.alert(`Desfazer a amizade com ${name}?`, undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Desfazer',
        style: 'destructive',
        onPress: async () => {
          setPending(true);
          try {
            await api(`/friends/${handle}`, { method: 'DELETE' });
            refresh();
          } finally {
            setPending(false);
          }
        },
      },
    ]);
  return <SmallButton label="Remover" disabled={pending} onPress={remove} />;
}

/** Linha de pessoa com foto, nome e @, abrindo o perfil. */
export function UserRow({ user, note, children }: { user: User; note?: string; children?: React.ReactNode }) {
  const c = usePalette();
  return (
    <View style={[styles.userRow, { backgroundColor: c.panel, borderColor: c.ink }]}>
      <Pressable onPress={() => user.handle && router.push(to.user(user.handle))} style={styles.userWho} accessibilityRole="link">
        <Avatar user={user} size="sm" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.name, { color: c.fg }]} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={[styles.small, { color: c.muted }]} numberOfLines={1}>
            <Text style={{ color: c.link }}>@{user.handle}</Text>
            {note ? ` · ${note}` : ''}
          </Text>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

function SmallButton({ label, onPress, primary, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[
        styles.small_btn,
        primary ? { backgroundColor: c.brand, borderColor: c.ink } : { borderColor: c.surface },
        disabled && { opacity: 0.5 },
      ]}>
      <Text style={{ fontFamily: fonts.extrabold, fontSize: 13, color: primary ? c.onBrand : c.fg }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap6: { gap: 6 },
  gap8: { gap: 8 },
  gap10: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  formRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  addBtn: { width: 118 },
  error: { fontFamily: fonts.bold, fontSize: 13 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  name: { fontFamily: fonts.extrabold, fontSize: 15 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 3, borderRadius: 18, padding: 10 },
  userWho: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  small_btn: { height: 36, borderWidth: 2, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center' },
});
