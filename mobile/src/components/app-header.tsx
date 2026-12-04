import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fence } from '@/components/backdrop';
import { BackIcon, BellIcon, GearIcon } from '@/components/icons';
import { Logo } from '@/components/logo';
import { api } from '@/lib/api';
import { fonts, usePalette } from '@/theme';

/**
 * Botão quadrado de cabeçalho: contorno grosso, fundo de superfície (os botões de seta do web).
 * O selo vermelho mostra a contagem de não lidas.
 */
export function HeaderButton({ label, onPress, children, badge }: { label: string; onPress: () => void; children: ReactNode; badge?: number }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.button, { borderColor: c.ink, backgroundColor: pressed ? c.panel : c.surface }]}>
      {children}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: c.live, borderColor: c.ink }]}>
          <Text style={[styles.badgeText, { color: c.onLive }]}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Sininho com a contagem de não lidas (o mesmo cache do perfil, atualiza a cada minuto). */
export function BellButton() {
  const c = usePalette();
  const unread = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => api<{ data: { count: number } }>('/notifications/unread-count').then((r) => r.data.count),
    refetchInterval: 60_000,
  });
  const count = unread.data ?? 0;
  return (
    <HeaderButton
      label={count === 0 ? 'Notificações' : `Notificações: ${count} não ${count === 1 ? 'lida' : 'lidas'}`}
      onPress={() => router.push('/notificacoes')}
      badge={count}>
      <BellIcon color={c.fg} size={20} />
    </HeaderButton>
  );
}

export function SettingsButton() {
  const c = usePalette();
  return (
    <HeaderButton label="Configurações" onPress={() => router.push('/configuracoes')}>
      <GearIcon color={c.fg} size={20} />
    </HeaderButton>
  );
}

/** Faixa de alambrado com contorno embaixo: a moldura de todo cabeçalho do app (header.fence do web). */
function HeaderFrame({ children }: { children: ReactNode }) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.frame, { paddingTop: insets.top + 8, borderBottomColor: c.ink }]}>
      <Fence />
      {children}
    </View>
  );
}

/** Cabeçalho das abas: a marca à esquerda (volta para Jogos) e o sininho, como o topo do web. */
export function AppHeader({ settings = false }: { /** Engrenagem de Configurações ao lado do sino (aba Perfil). */ settings?: boolean }) {
  return (
    <HeaderFrame>
      <Pressable onPress={() => router.navigate('/jogos')} accessibilityRole="link" accessibilityLabel="ClutchCall, ir para Jogos" hitSlop={6}>
        <Logo height={34} />
      </Pressable>
      <View style={styles.actions}>
        <BellButton />
        {settings ? <SettingsButton /> : null}
      </View>
    </HeaderFrame>
  );
}

/**
 * Cabeçalho das telas empilhadas (jogo, liga, jogador...): botão de voltar quadrado e o título em
 * Bungee. Com headerTransparent (perfil de outra pessoa, sobre o banner) só o botão aparece.
 */
export function StackHeader({ title, canGoBack, onBack, transparent }: { title: string; canGoBack: boolean; onBack: () => void; transparent?: boolean }) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const back = canGoBack ? (
    <HeaderButton label="Voltar" onPress={onBack}>
      <BackIcon color={c.fg} size={20} />
    </HeaderButton>
  ) : null;

  if (transparent) {
    return <View style={[styles.transparent, { paddingTop: insets.top + 8 }]}>{back}</View>;
  }
  return (
    <HeaderFrame>
      <View style={styles.titleRow}>
        {back}
        <Text style={[styles.title, { color: c.fg }]} numberOfLines={1} accessibilityRole="header">
          {title.toLocaleUpperCase('pt-BR')}
        </Text>
      </View>
    </HeaderFrame>
  );
}

const styles = StyleSheet.create({
  frame: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 3,
    overflow: 'hidden',
  },
  actions: { flexDirection: 'row', gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  title: { flex: 1, fontFamily: fonts.display, fontSize: 19 },
  transparent: { position: 'absolute', left: 16, top: 0 },
  button: { width: 44, height: 44, borderRadius: 14, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -7,
    right: -7,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 10 },
});
