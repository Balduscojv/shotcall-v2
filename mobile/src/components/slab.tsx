import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { hardShadow, usePalette } from '@/theme';

type Props = {
  children: ReactNode;
  /** Deslocamento da sombra chapada. */
  depth?: keyof typeof hardShadow;
  radius?: number;
  /** Fundo do cartão; padrão = painel. */
  color?: string;
  /** Cor do contorno; padrão = tinta. */
  border?: string;
  /** Inclinação em graus (os cartões "tortos de propósito" do web). */
  tilt?: number;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
};

/** Cartão da identidade visual: contorno grosso e sombra chapada deslocada, sem desfoque. */
export function Slab({ children, depth = 'md', radius = 20, color, border, tilt, style, faceStyle }: Props) {
  const c = usePalette();
  const d = hardShadow[depth];
  return (
    <View style={[{ marginRight: d, marginBottom: d }, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null, style]}>
      <View style={[styles.shadow, { top: d, left: d, right: -d, bottom: -d, borderRadius: radius, backgroundColor: c.ink }]} />
      <View style={[styles.face, { borderRadius: radius, backgroundColor: color ?? c.panel, borderColor: border ?? c.ink }, faceStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute' },
  face: { borderWidth: 3, overflow: 'hidden' },
});
