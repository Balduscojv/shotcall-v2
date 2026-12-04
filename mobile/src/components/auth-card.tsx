import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Concrete, Fence } from '@/components/backdrop';
import { Logo } from '@/components/logo';
import { fonts, hardShadow, usePalette } from '@/theme';

/**
 * Moldura das telas sem login (entrar, criar conta, esqueci a senha): a faixa de alambrado com a marca
 * no topo, o concreto atrás e o cartão com sombra chapada.
 */
export function AuthCard({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.safe}>
      <Concrete />
      <View style={[styles.top, { paddingTop: insets.top + 12, borderBottomColor: c.ink }]}>
        <Fence />
        <Logo height={38} />
      </View>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={styles.card}>
          <View style={[styles.cardShadow, { backgroundColor: c.ink }]} />
          <View style={[styles.cardFace, { backgroundColor: c.panel, borderColor: c.ink }]}>
            <View style={styles.heading}>
              <Text style={[styles.title, { color: c.fg }]} accessibilityRole="header">
                {title}
              </Text>
              <Text style={[styles.lead, { color: c.muted }]}>{lead}</Text>
            </View>
            {children}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Aviso de erro geral (sem campo) no topo do formulário. */
export function AuthAlert({ children, ok }: { children: ReactNode; ok?: boolean }) {
  const c = usePalette();
  return (
    <View
      style={[styles.alert, { backgroundColor: ok ? c.good : c.live, borderColor: c.ink }]}
      accessibilityRole="alert">
      <Text style={[styles.alertText, { color: ok ? '#0a0a0a' : '#ffffff' }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 3, overflow: 'hidden' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 28 },
  card: { marginRight: hardShadow.lg, marginBottom: hardShadow.lg },
  cardShadow: { position: 'absolute', top: hardShadow.lg, left: hardShadow.lg, right: -hardShadow.lg, bottom: -hardShadow.lg, borderRadius: 28 },
  cardFace: { borderWidth: 3, borderRadius: 28, padding: 22, gap: 20 },
  heading: { gap: 8 },
  title: { fontFamily: fonts.display, fontSize: 36 },
  lead: { fontFamily: fonts.sans, fontSize: 17, lineHeight: 24 },
  alert: { borderWidth: 3, borderRadius: 16, padding: 14 },
  alertText: { fontFamily: fonts.bold, fontSize: 16 },
});
