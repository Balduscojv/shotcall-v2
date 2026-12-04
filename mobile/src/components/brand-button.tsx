import { useId } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { fonts, hardShadow, usePalette } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /**
   * primary = cor da marca; hype = degradê da marca (chamada de destaque); secondary = fundo de painel;
   * danger = ações que apagam (sair da liga, excluir).
   */
  variant?: 'primary' | 'hype' | 'secondary' | 'danger';
  size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
};

/**
 * Botão da marca (button.ts do web): contorno grosso e sombra chapada que "afunda" ao apertar.
 * Fica em React Native puro porque o @expo/ui não desenha a sombra chapada da identidade visual.
 */
export function BrandButton({ label, onPress, loading = false, disabled = false, variant = 'primary', size = 'lg', style }: Props) {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  const off = disabled || loading;
  const bg = variant === 'primary' || variant === 'hype' ? c.brand : variant === 'danger' ? c.live : c.panel;
  const fg = variant === 'secondary' ? c.fg : variant === 'danger' ? '#ffffff' : c.onBrand;
  const h = size === 'lg' ? 56 : 46;
  const d = size === 'lg' ? hardShadow.md : hardShadow.sm;

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: loading }}
      style={[{ height: h, marginRight: d, marginBottom: d }, style]}>
      {({ pressed }) => (
        <>
          <View style={[styles.shadow, { top: d, left: d, right: -d, bottom: -d, borderRadius: h / 2, backgroundColor: c.ink }]} />
          <View
            style={[
              styles.face,
              { borderRadius: h / 2, backgroundColor: bg, borderColor: c.ink, opacity: disabled ? 0.6 : 1 },
              pressed && !off && { transform: [{ translateX: d }, { translateY: d }] },
            ]}>
            {variant === 'hype' ? (
              <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
                <Defs>
                  <LinearGradient id={`${id}h`} x1="0" y1="0.4" x2="1" y2="0.6">
                    <Stop offset="0" stopColor={c.hypeFrom} />
                    <Stop offset="1" stopColor={c.hypeTo} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${id}h)`} />
              </Svg>
            ) : null}
            {loading ? (
              <ActivityIndicator color={fg} />
            ) : (
              <Text style={[styles.label, { color: fg, fontSize: size === 'lg' ? 18 : 15 }]}>{label.toUpperCase()}</Text>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute' },
  face: { flex: 1, borderWidth: 3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 16 },
  label: { fontFamily: fonts.display, letterSpacing: 0.5 },
});
