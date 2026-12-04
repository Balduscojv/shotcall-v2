import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BallIcon, CalendarIcon, PersonIcon, ShieldIcon, TrophyIcon } from '@/components/icons';
import { fonts, usePalette } from '@/theme';

type Tab = { label: string; Icon: ComponentType<{ size?: number; color: string }> };

/** As abas na ordem do menu do web. "adm" só existe na pilha de quem é admin (Tabs.Protected). */
const TABS: Record<string, Tab> = {
  jogos: { label: 'Jogos', Icon: CalendarIcon },
  time: { label: 'Time', Icon: BallIcon },
  ligas: { label: 'Ligas', Icon: TrophyIcon },
  perfil: { label: 'Perfil', Icon: PersonIcon },
  adm: { label: 'Adm', Icon: ShieldIcon },
};

/**
 * Barra de abas do ClutchCall, no lugar da barra nativa: uma placa flutuante com contorno grosso e
 * sombra chapada. A aba ativa vira a pílula na cor da marca, como os botões do web.
 */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const c = usePalette();
  const routes = state.routes.filter((r) => TABS[r.name]);
  const compact = routes.length > 4;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: c.ground }]}>
      <View style={[styles.shadow, { backgroundColor: c.ink }]} />
      <View style={[styles.bar, { backgroundColor: c.panel, borderColor: c.ink }]} accessibilityRole="tablist">
        {routes.map((route) => {
          const tab = TABS[route.name];
          const focused = state.routes[state.index]?.key === route.key;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              void Haptics.selectionAsync();
              navigateToTab(route.key);
            }
          };

          if (focused) {
            return (
              <View key={route.key} style={styles.activeWrap}>
                <View style={[styles.activeShadow, { backgroundColor: c.ink }]} />
                <Pressable
                  onPress={onPress}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: true }}
                  accessibilityLabel={tab.label}
                  style={[styles.active, { backgroundColor: c.brand, borderColor: c.ink, paddingHorizontal: compact ? 10 : 14 }]}>
                  <tab.Icon size={20} color={c.onBrand} />
                  <Text style={[styles.activeLabel, { color: c.onBrand }]}>{tab.label.toUpperCase()}</Text>
                </Pressable>
              </View>
            );
          }
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
              accessibilityLabel={tab.label}
              hitSlop={4}
              style={({ pressed }) => [styles.item, { width: compact ? 50 : 58, opacity: pressed ? 0.6 : 1 }]}>
              <tab.Icon size={22} color={c.subtle} />
              <Text style={[styles.label, { color: c.subtle }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 14, paddingTop: 8 },
  shadow: { position: 'absolute', left: 19, right: 9, top: 13, height: 70, borderRadius: 24 },
  bar: {
    height: 70,
    marginRight: 5,
    borderWidth: 3,
    borderRadius: 24,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  active: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 46, borderWidth: 3, borderRadius: 15 },
  activeWrap: { marginRight: 3, marginBottom: 3 },
  activeShadow: { position: 'absolute', left: 3, top: 3, right: -3, bottom: -3, borderRadius: 15 },
  activeLabel: { fontFamily: fonts.display, fontSize: 13 },
  item: { height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontFamily: fonts.bold, fontSize: 11 },
});
