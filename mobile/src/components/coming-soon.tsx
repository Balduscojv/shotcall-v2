import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { fonts, hardShadow, usePalette } from '@/theme';

/**
 * Aba ainda não migrada (ver migration-progress.md). Some quando a tela de verdade chegar.
 * O ScrollView é o primeiro filho para o título grande e a aba nativa se ajustarem ao rolar.
 */
export function ComingSoon({ title, children }: { title: string; children: string }) {
  const c = usePalette();

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <View style={[styles.shadow, { backgroundColor: c.ink }]} />
        <View style={[styles.face, { backgroundColor: c.panel, borderColor: c.ink }]}>
          <Text style={[styles.title, { color: c.fg }]}>{title}</Text>
          <Text style={[styles.body, { color: c.muted }]}>{children}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20 },
  card: { marginRight: hardShadow.md, marginBottom: hardShadow.md },
  shadow: {
    position: 'absolute',
    top: hardShadow.md,
    left: hardShadow.md,
    right: -hardShadow.md,
    bottom: -hardShadow.md,
    borderRadius: 24,
  },
  face: { borderWidth: 3, borderRadius: 24, padding: 20, gap: 10 },
  title: { fontFamily: fonts.display, fontSize: 22 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 23 },
});
