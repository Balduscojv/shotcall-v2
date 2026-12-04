import { Host, Switch } from '@expo/ui';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { useThemePreference } from '@/lib/theme-preference';
import { fonts, hardShadow, usePalette } from '@/theme';

// Mesmo desenho do ThemeToggle do web: viewBox 150 × 56 mostrado em 96 × 36.
const W = 96;
const H = 36;
const K = W / 150;
// Ponto de chegada da bola dentro da cesta (translate(88px, 6px) no web), já na escala da tela.
const IN_X = 88 * K;
const IN_Y = 6 * K;

// Arco da bola (keyframes ball-in/ball-out do web): sobe, faz a curva e cai na rede.
const ARC_IN = [
  { x: 30, y: -14, at: 0.3 },
  { x: 62, y: -18, at: 0.25 },
  { x: 88, y: -8, at: 0.2 },
  { x: 88, y: 10, at: 0.15 },
  { x: 88, y: 6, at: 0.1 },
];
const ARC_OUT = [
  { x: 88, y: -8, at: 0.2 },
  { x: 62, y: -18, at: 0.25 },
  { x: 30, y: -14, at: 0.25 },
  { x: 0, y: 0, at: 0.3 },
];

/**
 * Seletor de tema (ThemeToggle do web): a bola faz o arco e cai na cesta ao ir para o claro;
 * sobe de volta ao voltar ao escuro. Ao lado, "Auto" segue o tema do sistema.
 */
export function ThemeToggle() {
  const c = usePalette();
  const { preference, setPreference } = useThemePreference();
  const light = useColorScheme() === 'light';
  const auto = preference === 'system';

  const x = useSharedValue(light ? IN_X : 0);
  const y = useSharedValue(light ? IN_Y : 0);
  const net = useSharedValue(1);
  const shown = useRef(light);

  // Acompanha o tema em uso (inclusive quando o Auto troca sozinho com o sistema). Só anima na troca.
  useEffect(() => {
    if (shown.current === light) return;
    shown.current = light;
    const path = light ? ARC_IN : ARC_OUT;
    const total = light ? 900 : 800;
    const timing = (v: number, at: number) =>
      withTiming(v * K, { duration: total * at, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System });
    x.value = withSequence(...path.map((p) => timing(p.x, p.at)));
    y.value = withSequence(...path.map((p) => timing(p.y, p.at)));
    if (light) {
      // A rede balança quando a bola passa (net-swish do web).
      net.value = withSequence(
        withTiming(1, { duration: total * 0.65 }),
        withTiming(1.22, { duration: total * 0.13 }),
        withTiming(0.94, { duration: total * 0.12 }),
        withTiming(1, { duration: total * 0.1 }),
      );
    }
  }, [light, net, x, y]);

  const ballStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  // Escala a partir do topo da rede (transform-origin: 50% 0 no web).
  const netStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -NET_H / 2 }, { scaleY: net.value }, { translateY: NET_H / 2 }],
  }));

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => setPreference(light ? 'dark' : 'light')}
        accessibilityRole="switch"
        accessibilityLabel="Tema claro"
        accessibilityState={{ checked: light }}
        hitSlop={8}
        style={styles.wrap}>
        <View style={[styles.shadow, { backgroundColor: c.ink }]} />
        <View style={[styles.pill, { backgroundColor: c.surface, borderColor: c.ink }]}>
          {/* Atrás da bola: tabela e a metade de trás do aro. */}
          <Svg width={W} height={H} viewBox="0 0 150 56" style={StyleSheet.absoluteFill}>
            <Rect x="133" y="8" width="5" height="26" rx="1.5" fill={c.toggleFrame} />
            <Path d="M93 20A19 4.5 0 0 1 131 20" fill="none" stroke={c.toggleFrame} strokeWidth="3.5" strokeLinecap="round" />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, ballStyle]}>
            <Svg width={W} height={H} viewBox="0 0 150 56">
              <G>
                <Circle cx="24" cy="28" r="12" stroke={c.ink} strokeWidth="2.5" fill={c.toggleBall} />
                <Path
                  d="M24 16v24M12 28h24M15 19c5 5 5 13 0 18M33 19c-5 5-5 13 0 18"
                  fill="none"
                  stroke={c.ink}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.net, netStyle]}>
            <Svg width={W} height={NET_H} viewBox={`0 21 150 ${NET_H / K}`}>
              <Path d="M93 21L101 47L112 37L123 47L131 21" fill="none" stroke={c.fg} strokeWidth="2.6" />
              <Path d="M102 24L106 41M122 24L118 41" fill="none" stroke={c.fg} strokeWidth="2" />
            </Svg>
          </Animated.View>
          {/* Na frente da bola: a metade da frente do aro. */}
          <Svg width={W} height={H} viewBox="0 0 150 56" style={StyleSheet.absoluteFill}>
            <Path d="M93 20A19 4.5 0 0 0 131 20" fill="none" stroke={c.toggleFrame} strokeWidth="3.5" strokeLinecap="round" />
          </Svg>
        </View>
      </Pressable>

      <View style={styles.auto}>
        <Host matchContents>
          <Switch
            value={auto}
            onValueChange={(on) => setPreference(on ? 'system' : light ? 'light' : 'dark')}
          />
        </Host>
        <Text style={[styles.autoLabel, { color: c.muted }]}>Auto</Text>
      </View>
    </View>
  );
}

// A rede ocupa do y 21 ao 47 do viewBox (mais a espessura do traço).
const NET_H = 28 * K;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { width: W + 6, height: H + 6, marginRight: hardShadow.sm, marginBottom: hardShadow.sm },
  shadow: {
    position: 'absolute',
    top: hardShadow.sm,
    left: hardShadow.sm,
    right: -hardShadow.sm,
    bottom: -hardShadow.sm,
    borderRadius: 999,
  },
  pill: { flex: 1, borderWidth: 3, borderRadius: 999, overflow: 'hidden' },
  net: { position: 'absolute', left: 0, top: 21 * K, width: W, height: NET_H },
  auto: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  autoLabel: { fontFamily: fonts.bold, fontSize: 13 },
});
