// Peças pequenas e comuns às telas: etiquetas, títulos de seção, estado vazio, erro, "ao vivo".
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { fonts, hardShadow, usePalette } from '@/theme';

import { HoopLoader } from './hoop-loader';
import { Slab } from './slab';

/** Título de seção em Bungee (h2 do web: font-display text-2xl). */
export function SectionTitle({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = usePalette();
  return (
    <View style={[styles.sectionRow, style]}>
      <Text style={[styles.section, { color: c.fg }]} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

/** Etiqueta arredondada (chips de palpite, filtros). */
export function Pill({
  children,
  bg,
  fg,
  border,
  style,
  textStyle,
}: {
  children: ReactNode;
  bg?: string;
  fg?: string;
  border?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const c = usePalette();
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: bg ?? c.surface, borderColor: border ?? 'transparent', borderWidth: border ? 2 : 0 },
        style,
      ]}>
      <Text style={[styles.pillText, { color: fg ?? c.fg }, textStyle]}>{children}</Text>
    </View>
  );
}

/** Selo chapado com contorno e sombra (tier, AO VIVO, raridade). */
export function Stamp({ children, bg, fg = '#0a0a0a', tilt = 0, size = 11 }: { children: ReactNode; bg: string; fg?: string; tilt?: number; size?: number }) {
  const c = usePalette();
  return (
    <View style={[styles.stampWrap, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={[styles.stampShadow, { backgroundColor: c.ink }]} />
      <View style={[styles.stamp, { backgroundColor: bg, borderColor: c.ink }]}>
        <Text style={{ fontFamily: fonts.display, fontSize: size, color: fg }}>{children}</Text>
      </View>
    </View>
  );
}

/** Ponto que pulsa (animate-pulse-dot do web). */
export function PulseDot({ color, size = 8 }: { color: string; size?: number }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = withRepeat(withTiming(0.25, { duration: 700 }), -1, true);
  }, [o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

/** "AO VIVO" com o ponto pulsando (LiveBadge do web). */
export function LiveBadge({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const c = usePalette();
  const sm = size === 'sm';
  return (
    <View style={styles.stampWrap}>
      <View style={[styles.stampShadow, { backgroundColor: c.ink }]} />
      <View style={[styles.stamp, styles.live, { backgroundColor: c.live, borderColor: c.ink, paddingVertical: sm ? 2 : 4 }]}>
        <PulseDot color="#0a0a0a" />
        <Text style={{ fontFamily: fonts.display, fontSize: sm ? 10 : 12, color: c.onLive }}>AO VIVO</Text>
      </View>
    </View>
  );
}

/** Estado vazio (EmptyState do web): cartão com título em Bungee e explicação. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  const c = usePalette();
  return (
    <Slab depth="sm" faceStyle={styles.empty} style={styles.emptyWrap}>
      <Text style={[styles.emptyTitle, { color: c.fg }]}>{title}</Text>
      {children ? <Text style={[styles.emptyText, { color: c.muted }]}>{children}</Text> : null}
      {action}
    </Slab>
  );
}

/** Carregando a tela inteira. */
export function Loading({ label }: { label?: string }) {
  return (
    <View style={styles.center}>
      <HoopLoader label={label} />
    </View>
  );
}

/** Erro ao carregar, com "tentar de novo". */
export function ErrorState({ error, onRetry }: { error: Error | null; onRetry?: () => void }) {
  const c = usePalette();
  return (
    <View style={styles.center}>
      <EmptyState
        title="DEU RUIM"
        action={
          onRetry ? (
            <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
              <Text style={[styles.retry, { color: c.link }]}>Tentar de novo</Text>
            </Pressable>
          ) : null
        }>
        {error?.message ?? 'Não deu para carregar agora.'}
      </EmptyState>
    </View>
  );
}

/** Botão pequeno de texto com contorno (links "Ver tudo", setas). */
export function GhostButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const c = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.ghost,
        { borderColor: disabled ? c.surface : c.ink, backgroundColor: pressed ? c.surface : c.panel, opacity: disabled ? 0.5 : 1 },
      ]}>
      <Text style={[styles.ghostText, { color: c.fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  section: { fontFamily: fonts.display, fontSize: 20, flexShrink: 1 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.bold, fontSize: 12 },
  stampWrap: { alignSelf: 'flex-start', marginRight: 2, marginBottom: 2 },
  stampShadow: { position: 'absolute', top: 2, left: 2, right: -2, bottom: -2, borderRadius: 7 },
  stamp: { borderWidth: 2, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  emptyWrap: { alignSelf: 'stretch' },
  empty: { padding: 18, gap: 8 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 16 },
  emptyText: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  center: { flex: 1, justifyContent: 'center', padding: 20 },
  retry: { fontFamily: fonts.extrabold, fontSize: 15, marginTop: 4 },
  ghost: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginRight: hardShadow.sm },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 13 },
});
