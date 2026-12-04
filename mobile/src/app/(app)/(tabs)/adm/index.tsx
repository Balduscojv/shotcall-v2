import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardsPane, MarketPane, MissionsPane, UsersPane } from '@/components/admin/admin-panes';
import { useSession } from '@/lib/session';
import { fixed, fonts, hardShadow, usePalette } from '@/theme';

const TABS = [
  { key: 'usuarios', label: 'Usuários' },
  { key: 'premios', label: 'Prêmios' },
  { key: 'missoes', label: 'Missões' },
  { key: 'mercado', label: 'Mercado' },
] as const;
type Tab = (typeof TABS)[number]['key'];

/**
 * Moderação (web: /admin), só para admin: a aba nem existe para os outros e a API também barra.
 * Mesmas abas do site. Criar e editar prêmios e missões abre o formulário do site.
 */
export default function AdminScreen() {
  const c = usePalette();
  const { user } = useSession();
  const [tab, setTab] = useState<Tab>('usuarios');
  if (!user || user.role !== 'admin') return null;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = tab === t.key;
          return (
            <View key={t.key} style={on ? styles.onWrap : null}>
              {on ? <View style={[styles.onShadow, { backgroundColor: c.ink }]} /> : null}
              <Pressable
                onPress={() => setTab(t.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.tab, on ? { backgroundColor: fixed.lime, borderColor: c.ink } : { borderColor: c.surface }]}>
                <Text style={[styles.tabText, { color: on ? fixed.ink : c.fg }]}>{t.label}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      {tab === 'usuarios' ? <UsersPane me={user} /> : null}
      {tab === 'premios' ? <AwardsPane /> : null}
      {tab === 'missoes' ? <MissionsPane /> : null}
      {tab === 'mercado' ? <MarketPane /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  onWrap: { marginRight: hardShadow.sm, marginBottom: hardShadow.sm },
  onShadow: { position: 'absolute', left: hardShadow.sm, top: hardShadow.sm, right: -hardShadow.sm, bottom: -hardShadow.sm, borderRadius: 21 },
  tab: { height: 42, paddingHorizontal: 16, borderWidth: 2.5, borderRadius: 21, justifyContent: 'center' },
  tabText: { fontFamily: fonts.extrabold, fontSize: 14 },
});
