import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/cosmetics/avatar';
import { EmptyState, Loading } from '@/components/ui';
import { api, errorText, WEB_URL } from '@/lib/api';
import { rarityLabel, slotLabel, sourceLabel } from '@/lib/labels';
import { to } from '@/lib/links';
import type { AdminCosmetic, AdminMission, AdminRound, Paginated, Rarity, User, UserRole } from '@/lib/types';
import { fixed, fonts, hardShadow, usePalette } from '@/theme';

const roleLabel: Record<UserRole, string> = { admin: 'Admin', moderator: 'Moderador', player: 'Jogador' };
const roles: UserRole[] = ['player', 'moderator', 'admin'];
const rarityColor: Record<Rarity, string> = { COMMON: '#10b981', RARE: '#06b6d4', EPIC: '#8b5cf6', LEGENDARY: '#e6b325' };
const roundStatus: Record<AdminRound['status'], string> = {
  UPCOMING: 'Aguardando',
  OPEN: 'Aberto',
  LOCKED: 'Fechado (jogos rolando)',
  SETTLING: 'Apurando',
  SETTLED: 'Apurado',
};

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '—';

/** Criar e editar prêmios e missões tem formulário grande (imagem, condições): continua no site. */
const openWeb = (path: string) => (WEB_URL ? void WebBrowser.openBrowserAsync(`${WEB_URL}${path}`) : undefined);

function Intro({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  const c = usePalette();
  return (
    <View style={styles.intro}>
      <Text style={[styles.introTitle, { color: c.fg }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[styles.introText, { color: c.muted }]}>{children}</Text>
      {action}
    </View>
  );
}

/** Linha da moderação: cartão com contorno, sem sombra (as listas do admin do web). */
function Row({ children, dim }: { children: ReactNode; dim?: boolean }) {
  const c = usePalette();
  return <View style={[styles.row, { backgroundColor: c.panel, borderColor: c.ink, opacity: dim ? 0.7 : 1 }]}>{children}</View>;
}

/** Etiqueta com contorno (papel, raridade, situação da rodada). */
function Tag({ label, bg, fg = fixed.ink }: { label: string; bg: string; fg?: string }) {
  const c = usePalette();
  return (
    <View style={[styles.tag, { backgroundColor: bg, borderColor: c.ink }]}>
      <Text style={[styles.tagText, { color: fg }]}>{label}</Text>
    </View>
  );
}

function SmallButton({ label, onPress, tone = 'outline', disabled }: { label: string; onPress: () => void; tone?: 'outline' | 'lime' | 'danger'; disabled?: boolean }) {
  const c = usePalette();
  const bg = tone === 'lime' ? fixed.lime : c.surface;
  const fg = tone === 'lime' ? fixed.ink : tone === 'danger' ? c.danger : c.fg;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      hitSlop={4}
      style={({ pressed }) => [styles.small, { backgroundColor: bg, borderColor: c.ink, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 }]}>
      <Text style={[styles.smallText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Liga e desliga (ActiveToggle do web): pílula com bolinha, verde quando ativo. */
function ActiveSwitch({ active, label, onChange, busy }: { active: boolean; label: string; onChange: (next: boolean) => void; busy?: boolean }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={() => onChange(!active)}
      disabled={busy}
      accessibilityRole="switch"
      accessibilityState={{ checked: active, busy }}
      accessibilityLabel={`${label}: ${active ? 'ativo' : 'desativado'}`}
      hitSlop={8}
      style={[styles.switch, { borderColor: c.ink, backgroundColor: active ? fixed.lime : c.surface, opacity: busy ? 0.6 : 1 }]}>
      <View style={[styles.knob, { borderColor: c.ink, backgroundColor: c.chalk, left: active ? 20 : 2 }]} />
    </Pressable>
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  const c = usePalette();
  return (
    <View style={styles.addWrap}>
      <View style={[styles.addShadow, { backgroundColor: c.ink }]} />
      <Pressable onPress={onPress} accessibilityRole="button" style={[styles.add, { backgroundColor: c.chalk, borderColor: c.ink }]}>
        <Text style={[styles.addText, { color: fixed.ink }]}>+ {label}</Text>
      </Pressable>
    </View>
  );
}

export function UsersPane({ me }: { me: User }) {
  const c = usePalette();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<UserRole | null>(null);
  const [search, setSearch] = useState('');

  const query = new URLSearchParams({ page: '1' });
  if (search.trim()) query.set('q', search.trim());
  if (role) query.set('role', role);
  const users = useQuery({ queryKey: ['admin', 'users', search, role], queryFn: () => api<Paginated<User>>(`/admin/users?${query}`) });

  const change = useMutation({
    mutationFn: ({ handle, next }: { handle: string; next: UserRole }) =>
      api(`/admin/users/${encodeURIComponent(handle)}/role`, { method: 'PATCH', body: { role: next } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
    onError: (e) => Alert.alert('Não deu para mudar o papel', errorText(e, 'role')),
  });

  const pickRole = (u: User) =>
    Alert.alert(`Papel de ${u.name}`, 'Admin tem acesso a toda a moderação.', [
      ...roles
        .filter((r) => r !== (u.role ?? 'player'))
        .map((r) => ({ text: roleLabel[r], onPress: () => u.handle && change.mutate({ handle: u.handle, next: r }) })),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);

  return (
    <>
      <Intro title="MODERAÇÃO DE USUÁRIOS">Defina quem é admin, moderador ou jogador. Toda conta nova começa como jogador.</Intro>
      <TextInput
        value={q}
        onChangeText={setQ}
        onSubmitEditing={() => setSearch(q)}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="Buscar por nome ou @"
        placeholderTextColor={c.subtle}
        accessibilityLabel="Buscar por nome ou @"
        style={[styles.search, { color: c.fg, backgroundColor: c.surface, borderColor: c.ink }]}
      />
      <View style={styles.chips}>
        {([null, ...roles] as (UserRole | null)[]).map((r) => {
          const on = role === r;
          return (
            <Pressable
              key={r ?? 'all'}
              onPress={() => setRole(r)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, { borderColor: c.ink, backgroundColor: on ? c.fg : c.panel }]}>
              <Text style={[styles.chipText, { color: on ? c.ground : c.muted }]}>{r ? roleLabel[r] : 'Todos'}</Text>
            </Pressable>
          );
        })}
      </View>
      {users.isPending ? (
        <Loading />
      ) : users.isError ? (
        <EmptyState title="DEU RUIM">{errorText(users.error)}</EmptyState>
      ) : users.data.data.length === 0 ? (
        <EmptyState title="NINGUÉM POR AQUI">Nenhum usuário bate com esse filtro.</EmptyState>
      ) : (
        <>
          <Text style={[styles.count, { color: c.muted }]}>
            {users.data.meta.total === 1 ? '1 usuário' : `${users.data.meta.total} usuários`}
          </Text>
          {users.data.data.map((u) => {
            const r = u.role ?? 'player';
            const isMe = u.id === me.id;
            return (
              <Row key={u.id}>
                <Pressable
                  style={styles.who}
                  onPress={() => u.handle && router.push(to.user(u.handle))}
                  accessibilityRole="link"
                  accessibilityLabel={`${u.name}, ${roleLabel[r]}`}>
                  <Avatar user={u} size="sm" />
                  <View style={styles.whoText}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: c.fg }]} numberOfLines={1}>
                        {u.name}
                      </Text>
                      <Tag label={roleLabel[r]} bg={r === 'admin' ? c.brand : r === 'moderator' ? fixed.cyan : c.surface} fg={r === 'admin' ? c.onBrand : r === 'moderator' ? fixed.ink : c.fg} />
                    </View>
                    <Text style={[styles.meta, { color: c.link }]} numberOfLines={1}>
                      @{u.handle}
                      {u.email ? <Text style={{ color: c.subtle }}> · {u.email}</Text> : null}
                    </Text>
                  </View>
                </Pressable>
                {isMe ? (
                  <Text style={[styles.meta, { color: c.subtle }]}>você</Text>
                ) : (
                  <SmallButton label="Papel" onPress={() => pickRole(u)} disabled={change.isPending} />
                )}
              </Row>
            );
          })}
        </>
      )}
    </>
  );
}

export function AwardsPane() {
  const c = usePalette();
  const qc = useQueryClient();
  const catalog = useQuery({ queryKey: ['admin', 'cosmetics'], queryFn: () => api<{ data: AdminCosmetic[] }>('/admin/cosmetics').then((r) => r.data) });
  const toggle = useMutation({
    mutationFn: ({ key, active }: { key: string; active: boolean }) => api(`/admin/cosmetics/${encodeURIComponent(key)}`, { method: 'POST', body: { active } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'cosmetics'] }),
    onError: (e) => Alert.alert('Não deu para mudar', errorText(e, 'active')),
  });

  return (
    <>
      <Intro title="PRÊMIOS" action={WEB_URL ? <AddButton label="Novo prêmio" onPress={() => openWeb('/admin/premios/novo')} /> : null}>
        Ative ou desative banners, molduras e títulos. Desativado não sai mais para ninguém; quem tem continua usando.
      </Intro>
      {catalog.isPending ? (
        <Loading />
      ) : catalog.isError ? (
        <EmptyState title="DEU RUIM">{errorText(catalog.error)}</EmptyState>
      ) : (
        catalog.data.map((item) => (
          <Row key={item.key} dim={!item.active}>
            <View style={[styles.rarityBar, { backgroundColor: rarityColor[item.rarity] }]} />
            <Pressable style={styles.whoText} onPress={() => openWeb(`/admin/premios/${encodeURIComponent(item.key)}`)} accessibilityRole="button">
              <Text style={[styles.name, { color: c.fg }]}>{item.name}</Text>
              <Text style={[styles.meta, { color: c.subtle }]}>
                {rarityLabel[item.rarity]} · {slotLabel[item.slot]}
                {item.source ? ` · ${sourceLabel[item.source] ?? item.source}` : ''} · {item.owners_count} com o prêmio
              </Text>
              {item.secret ? <Text style={[styles.meta, { color: c.subtle, fontFamily: fonts.extrabold }]}>MISSÃO SECRETA</Text> : null}
            </Pressable>
            <ActiveSwitch
              active={item.active}
              label={item.name}
              busy={toggle.isPending && toggle.variables?.key === item.key}
              onChange={(active) => toggle.mutate({ key: item.key, active })}
            />
          </Row>
        ))
      )}
    </>
  );
}

export function MissionsPane() {
  const c = usePalette();
  const qc = useQueryClient();
  const missions = useQuery({ queryKey: ['admin', 'missions'], queryFn: () => api<{ data: AdminMission[] }>('/admin/missions').then((r) => r.data) });
  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => api(`/admin/missions/${id}/active`, { method: 'PATCH', body: { active } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'missions'] }),
    onError: (e) => Alert.alert('Não deu para mudar', errorText(e, 'active')),
  });

  return (
    <>
      <Intro title="MISSÕES" action={WEB_URL ? <AddButton label="Nova missão" onPress={() => openWeb('/admin/missoes/nova')} /> : null}>
        Cada missão junta uma condição, os números dela e os prêmios que libera.
      </Intro>
      {missions.isPending ? (
        <Loading />
      ) : missions.isError ? (
        <EmptyState title="DEU RUIM">{errorText(missions.error)}</EmptyState>
      ) : missions.data.length === 0 ? (
        <EmptyState title="NENHUMA MISSÃO">Crie a primeira no site: escolha a condição e os prêmios que ela libera.</EmptyState>
      ) : (
        missions.data.map((m) => (
          <Row key={m.id} dim={!m.active}>
            <Pressable style={styles.whoText} onPress={() => openWeb(`/admin/missoes/${m.id}`)} accessibilityRole="button">
              <Text style={[styles.name, { color: c.fg }]}>{m.name}</Text>
              <Text style={[styles.meta, { color: c.subtle }]}>
                {m.condition_label}
                {Object.entries(m.params_display).map(([k, v]) => ` · ${k}: ${v}`)}
              </Text>
              {m.rewards.length ? (
                <Text style={[styles.meta, { color: c.good, fontFamily: fonts.bold }]}>Libera: {m.rewards.map((r) => r.name).join(', ')}</Text>
              ) : null}
            </Pressable>
            <ActiveSwitch
              active={m.active}
              label={m.name}
              busy={toggle.isPending && toggle.variables?.id === m.id}
              onChange={(active) => toggle.mutate({ id: m.id, active })}
            />
          </Row>
        ))
      )}
    </>
  );
}

export function MarketPane() {
  const c = usePalette();
  const qc = useQueryClient();
  const rounds = useQuery({ queryKey: ['admin', 'rounds'], queryFn: () => api<{ data: AdminRound[] }>('/admin/fantasy/rounds').then((r) => r.data) });
  const run = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'open' | 'close' }) => api(`/admin/fantasy/rounds/${id}/${action}`, { method: 'POST', body: {} }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'rounds'] });
      void qc.invalidateQueries({ queryKey: ['fantasy'] });
    },
    onError: (e) => Alert.alert('Não deu certo', errorText(e)),
  });

  const confirm = (r: AdminRound, action: 'open' | 'close') =>
    Alert.alert(
      action === 'open' ? `Abrir o mercado da rodada ${r.number}?` : `Fechar o mercado da rodada ${r.number}?`,
      action === 'open'
        ? 'Todos os jogadores já poderão escalar.'
        : 'Ele volta a ficar indisponível. Os times salvos ficam guardados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: action === 'open' ? 'Abrir agora' : 'Fechar', style: action === 'close' ? 'destructive' : 'default', onPress: () => run.mutate({ id: r.id, action }) },
      ],
    );

  return (
    <>
      <Intro title="MERCADO DO FANTASY">
        Abra o mercado de uma rodada antes da abertura oficial para conferir preços, médias e montar times. Quando a rodada anterior
        for apurada, o sistema abre a seguinte sozinho. Horários em Brasília.
      </Intro>
      {rounds.isPending ? (
        <Loading />
      ) : rounds.isError ? (
        <EmptyState title="DEU RUIM">{errorText(rounds.error)}</EmptyState>
      ) : rounds.data.length === 0 ? (
        <EmptyState title="SEM RODADAS">Nenhuma rodada pendente na temporada atual.</EmptyState>
      ) : (
        rounds.data.map((r) => (
          <Row key={r.id}>
            <Text style={[styles.roundNumber, { color: c.fg }]}>{r.number}</Text>
            <View style={styles.whoText}>
              <Tag label={roundStatus[r.status]} bg={r.status === 'OPEN' ? fixed.lime : c.surface} fg={r.status === 'OPEN' ? fixed.ink : c.fg} />
              <Text style={[styles.meta, { color: c.muted }]}>
                Jogos de {when(r.starts_at)} a {when(r.ends_at)} · fecha {when(r.lock_at)}
              </Text>
              <Text style={[styles.meta, { color: c.subtle }]}>
                {r.prices} preço(s) · {r.teams} time(s) salvo(s)
              </Text>
            </View>
            {r.can_open ? <SmallButton label="Abrir" tone="lime" onPress={() => confirm(r, 'open')} disabled={run.isPending} /> : null}
            {r.can_close ? <SmallButton label="Fechar" tone="danger" onPress={() => confirm(r, 'close')} disabled={run.isPending} /> : null}
          </Row>
        ))
      )}
    </>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 6 },
  introTitle: { fontFamily: fonts.display, fontSize: 22 },
  introText: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 3, borderRadius: 18 },
  who: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  whoText: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.extrabold, fontSize: 15 },
  meta: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
  count: { fontFamily: fonts.semibold, fontSize: 13 },
  tag: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  tagText: { fontFamily: fonts.extrabold, fontSize: 10 },
  small: { height: 36, paddingHorizontal: 12, borderWidth: 2.5, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  smallText: { fontFamily: fonts.extrabold, fontSize: 12 },
  switch: { width: 46, height: 28, borderWidth: 3, borderRadius: 14 },
  knob: { position: 'absolute', top: 2, width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  rarityBar: { width: 8, alignSelf: 'stretch', borderRadius: 4 },
  search: { height: 46, borderWidth: 3, borderRadius: 23, paddingHorizontal: 16, fontFamily: fonts.semibold, fontSize: 15 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { height: 34, paddingHorizontal: 12, borderWidth: 2, borderRadius: 17, justifyContent: 'center' },
  chipText: { fontFamily: fonts.extrabold, fontSize: 12 },
  roundNumber: { fontFamily: fonts.score, fontSize: 30, width: 40, textAlign: 'center' },
  addWrap: { alignSelf: 'flex-start', marginTop: 6, marginRight: hardShadow.sm, marginBottom: hardShadow.sm },
  addShadow: { position: 'absolute', left: hardShadow.sm, top: hardShadow.sm, right: -hardShadow.sm, bottom: -hardShadow.sm, borderRadius: 16 },
  add: { height: 46, paddingHorizontal: 16, borderWidth: 3, borderRadius: 16, justifyContent: 'center' },
  addText: { fontFamily: fonts.extrabold, fontSize: 15 },
});
