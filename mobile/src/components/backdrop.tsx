import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { usePalette } from '@/theme';

/**
 * Concreto (utilitário concrete do web): fundo do app com duas grades de pontinhos desencontradas,
 * 7 px e 13 px, a segunda deslocada 3 × 5. Fica atrás do conteúdo, sem receber toque.
 */
export function Concrete() {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.ground }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id={`${id}a`} patternUnits="userSpaceOnUse" width="7" height="7">
            <Circle cx="0.6" cy="0.6" r="0.6" fill={c.dotA} />
          </Pattern>
          <Pattern id={`${id}b`} patternUnits="userSpaceOnUse" width="13" height="13" x="3" y="5">
            <Circle cx="0.6" cy="0.6" r="0.6" fill={c.dotB} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}a)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
      </Svg>
    </View>
  );
}

/** Alambrado (utilitário fence do web): trama em X, traço de 2 px a cada 24 px. Fundo dos cabeçalhos. */
export function Fence() {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.fence }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id={`${id}a`} patternUnits="userSpaceOnUse" width="24" height="24" patternTransform="rotate(45)">
            <Rect x="0" y="0" width="2" height="24" fill={c.fenceLine} />
          </Pattern>
          <Pattern id={`${id}b`} patternUnits="userSpaceOnUse" width="24" height="24" patternTransform="rotate(-45)">
            <Rect x="0" y="0" width="2" height="24" fill={c.fenceLine} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}a)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
      </Svg>
    </View>
  );
}

/** Envolve uma tela com o concreto por trás (screenLayout dos navegadores). */
export function ScreenBackdrop({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.fill, style]}>
      <Concrete />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
