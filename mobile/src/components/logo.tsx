import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, usePalette } from '@/theme';

/** Marca do ClutchCall (Logo.tsx do web): tabela com a bola e o nome com "CALL" na cor da marca. */
export function Logo({ height = 40 }: { height?: number }) {
  const c = usePalette();
  // Proporção do arquivo original (web/public/brand/clutchcall-logo.png): 680 × 607.
  const width = Math.round((height * 680) / 607);

  return (
    <View style={styles.row} accessible accessibilityLabel="ClutchCall">
      <Image source={require('@/assets/images/logo.png')} style={{ width, height }} contentFit="contain" />
      <Text style={[styles.name, { color: c.fg, fontSize: height * 0.6 }]}>
        CLUTCH<Text style={{ color: c.brand }}>CALL</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: fonts.display },
});
