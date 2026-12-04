import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { fonts, usePalette } from '@/theme';

// Desenho do HoopLoader do web (viewBox 215 × 210). A bola gira em volta do aro: passa por trás
// dele (camada de baixo) e pela frente (camada de cima), trocando de camada a cada meia volta.
const NET_BACK =
  'M137 100L133.8 116.3M137 100L133.8 125.7M35 100L44.2 125.7M35 100L44.2 116.3M40.1 88.7L44.2 116.3M40.1 88.7L53 107.9M54.2 79.7L53 107.9M54.2 79.7L69 102.1M74.7 74.7L69 102.1M74.7 74.7L89 100M97.3 74.7L89 100M97.3 74.7L109 102.1M117.8 79.7L109 102.1M117.8 79.7L125 107.9M131.9 88.7L125 107.9M131.9 88.7L133.8 116.3M44.2 116.3L51 142M44.2 116.3L55.1 135.1M53 107.9L55.1 135.1M53 107.9L66.4 129.5M69 102.1L66.4 129.5M69 102.1L82.9 126.4M89 100L82.9 126.4M89 100L101.1 126.4M109 102.1L101.1 126.4M109 102.1L117.6 129.5M125 107.9L117.6 129.5M125 107.9L128.9 135.1M133.8 116.3L128.9 135.1M133.8 116.3L133 142M133 142L130.1 159.3M133 142L130.1 164.7M51 142L59.9 164.7M51 142L59.9 159.3M55.1 135.1L59.9 159.3M55.1 135.1L66.9 154.5M66.4 129.5L66.9 154.5M66.4 129.5L79.4 151.2M82.9 126.4L79.4 151.2M82.9 126.4L95 150M101.1 126.4L95 150M101.1 126.4L110.6 151.2M117.6 129.5L110.6 151.2M117.6 129.5L123.1 154.5M128.9 135.1L123.1 154.5M128.9 135.1L130.1 159.3M59.9 159.3L67 182M59.9 159.3L70.1 178.1M66.9 154.5L70.1 178.1M66.9 154.5L78.7 175M79.4 151.2L78.7 175M79.4 151.2L91.1 173.2M95 150L91.1 173.2M95 150L104.9 173.2M110.6 151.2L104.9 173.2M110.6 151.2L117.3 175M123.1 154.5L117.3 175M123.1 154.5L125.9 178.1M130.1 159.3L125.9 178.1M130.1 159.3L129 182';
const NET_FRONT =
  'M131.9 111.3L133.8 125.7M131.9 111.3L125 134.1M117.8 120.3L125 134.1M117.8 120.3L109 139.9M97.3 125.3L109 139.9M97.3 125.3L89 142M74.7 125.3L89 142M74.7 125.3L69 139.9M54.2 120.3L69 139.9M54.2 120.3L53 134.1M40.1 111.3L53 134.1M40.1 111.3L44.2 125.7M133.8 125.7L133 142M133.8 125.7L128.9 148.9M125 134.1L128.9 148.9M125 134.1L117.6 154.5M109 139.9L117.6 154.5M109 139.9L101.1 157.6M89 142L101.1 157.6M89 142L82.9 157.6M69 139.9L82.9 157.6M69 139.9L66.4 154.5M53 134.1L66.4 154.5M53 134.1L55.1 148.9M44.2 125.7L55.1 148.9M44.2 125.7L51 142M128.9 148.9L130.1 164.7M128.9 148.9L123.1 169.5M117.6 154.5L123.1 169.5M117.6 154.5L110.6 172.8M101.1 157.6L110.6 172.8M101.1 157.6L95 174M82.9 157.6L95 174M82.9 157.6L79.4 172.8M66.4 154.5L79.4 172.8M66.4 154.5L66.9 169.5M55.1 148.9L66.9 169.5M55.1 148.9L59.9 164.7M130.1 164.7L129 182M130.1 164.7L125.9 185.9M123.1 169.5L125.9 185.9M123.1 169.5L117.3 189M110.6 172.8L117.3 189M110.6 172.8L104.9 190.8M95 174L104.9 190.8M95 174L91.1 190.8M79.4 172.8L91.1 190.8M79.4 172.8L78.7 189M66.9 169.5L78.7 189M66.9 169.5L70.1 185.9M59.9 164.7L70.1 185.9M59.9 164.7L67 182';
const RIM_BACK = 'M35 100 A51 26 0 0 1 137 100';
const RIM_FRONT = 'M35 100 A51 26 0 0 0 137 100';
const BOARD = 'M40 58 L212 10 L212 132 L34 204 Z';
const SQUARE = 'M95.7 97.2 L153.9 78 L153 133.9 L94 156.5 Z';
const PAD = 'M34.6 189.4 L212 119.8 L212 132 L34 204 Z';

const VB_W = 215;
const VB_H = 210;
const BALL_R = 23;

/** Elipse rx 43, ry 25 em volta do centro do aro (86, 100). Metade de baixo da volta = na frente. */
function orbit(t: number, k: number, front: boolean) {
  'worklet';
  const a = t * Math.PI * 2;
  const x = 86 + 43 * Math.sin(a);
  const y = 100 + 25 * Math.cos(a) - 14;
  const isFront = Math.cos(a) >= 0;
  return {
    opacity: isFront === front ? 1 : 0,
    transform: [{ translateX: (x - (BALL_R + 2)) * k }, { translateY: (y - (BALL_R + 2)) * k }, { rotate: `${t * 360}deg` }],
  };
}

function Ball({ k }: { k: number }) {
  const s = (BALL_R + 2) * 2 * k;
  return (
    <Svg width={s} height={s} viewBox="61 61 50 50">
      <Circle cx="86" cy="86" r="23" fill="#FF5A1F" stroke="#0A0A0A" strokeWidth="3.5" />
      <Path d="M86 63v46M63 86h46M70 70c8 7 8 25 0 32M102 70c-8 7-8 25 0 32" fill="none" stroke="#0A0A0A" strokeWidth="3" />
    </Svg>
  );
}

/** Carregando: a bola gira em volta do aro (HoopLoader do web). */
export function HoopLoader({ label = 'CARREGANDO', size = 130 }: { label?: string | null; size?: number }) {
  const c = usePalette();
  const k = size / VB_W;
  const h = VB_H * k;
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.linear, reduceMotion: ReduceMotion.System }),
      -1,
      false,
    );
  }, [t]);

  const back = useAnimatedStyle(() => orbit(t.value, k, false));
  const front = useAnimatedStyle(() => orbit(t.value, k, true));

  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel="Carregando">
      <View style={{ width: size, height: h }}>
        <Svg width={size} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`} style={StyleSheet.absoluteFill}>
          <Path d={BOARD} fill="#22D3EE" fillOpacity={0.16} stroke="#0A0A0A" strokeWidth="7" strokeLinejoin="round" />
          <Path d={BOARD} fill="none" stroke={c.fg} strokeWidth="3.5" strokeLinejoin="round" />
          <Path d={SQUARE} fill="none" stroke={c.fg} strokeWidth="4" strokeLinejoin="round" />
          <Path d={PAD} fill="#0A0A0A" />
          <Path d="M112 104 L136 96 L138 134 L110 146 Z" fill="#FF5A1F" stroke="#0A0A0A" strokeWidth="3.5" strokeLinejoin="round" />
          <Path d="M136 96 L146 100 L148 136 L138 134" fill="#B83E12" stroke="#0A0A0A" strokeWidth="3" strokeLinejoin="round" />
          <Path d={NET_BACK} fill="none" stroke={c.fg} strokeWidth="2" strokeLinecap="round" opacity={0.45} />
          <Path d={RIM_BACK} fill="none" stroke="#B83E12" strokeWidth="5" strokeLinecap="round" />
        </Svg>
        <Animated.View style={[styles.ball, back]}>
          <Ball k={k} />
        </Animated.View>
        <Svg width={size} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={NET_FRONT} fill="none" stroke={c.fg} strokeWidth="2.6" strokeLinecap="round" />
          <Path d={RIM_FRONT} fill="none" stroke="#FF5A1F" strokeWidth="6" strokeLinecap="round" />
          <Path d={RIM_FRONT} fill="none" stroke="#0A0A0A" strokeWidth="2" strokeLinecap="round" opacity={0.35} />
        </Svg>
        <Animated.View style={[styles.ball, front]}>
          <Ball k={k} />
        </Animated.View>
      </View>
      {label ? <Text style={[styles.label, { color: c.muted }]}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 32 },
  ball: { position: 'absolute', left: 0, top: 0 },
  label: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 3 },
});
