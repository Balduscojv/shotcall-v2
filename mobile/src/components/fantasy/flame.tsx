import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { fixed, usePalette } from '@/theme';

/** Foguinho do cestinha (pontua em dobro). Cinza quando apagado, laranja quando aceso. */
export function Flame({ lit = true, size = 14 }: { lit?: boolean; size?: number }) {
  const c = usePalette();
  return (
    <Svg width={size} height={Math.round(size * 1.25)} viewBox="0 0 16 20">
      <Path
        d="M8 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"
        fill={lit ? fixed.flame : c.subtle}
        stroke={c.ink}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {lit ? <Path d="M8 9c.6 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5 1.2-2.4 1.6-3.6.5.8 1 1.2 1.4 1.2 0-1.3-.5-2.2 0-3.1z" fill={fixed.yellow} /> : null}
    </Svg>
  );
}

const FLAMES = 12;

function Tongue({ i, t, r }: { i: number; t: SharedValue<number>; r: number }) {
  const big = i % 2 === 0;
  const size = big ? 20 : 14;
  const phase = (i * 0.17) % 0.5;
  const style = useAnimatedStyle(() => {
    // Tremula fora de tempo: cada labareda com um atraso diferente.
    const v = Math.sin((t.value + phase) * Math.PI * 4);
    return { transform: [{ scaleY: 1 + 0.09 * (v + 1) }, { rotate: `${v * 4}deg` }] };
  });
  return (
    <View style={[styles.spoke, { transform: [{ rotate: `${(360 / FLAMES) * i}deg` }] }]}>
      <Animated.View
        style={[
          { position: 'absolute', left: -size / 2, bottom: r - (big ? 8 : 6), transformOrigin: 'bottom' },
          style,
        ]}>
        <Flame size={size} />
      </Animated.View>
    </View>
  );
}

/**
 * Anel de fogo atrás do círculo do cestinha: 12 labaredas apontando para fora, tremulando fora de
 * tempo, sobre um brilho de brasa que pulsa (OnFire do web). `r` = raio do círculo.
 */
export function OnFire({ r }: { r: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1, false);
  }, [t]);
  const glow = useAnimatedStyle(() => {
    const v = Math.sin(t.value * Math.PI * 2);
    return { opacity: 0.85 + 0.15 * v, transform: [{ scale: 1 + 0.07 * v }] };
  });
  const g = r + 24;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View style={[{ position: 'absolute', width: g * 2, height: g * 2 }, glow]}>
        <Svg width={g * 2} height={g * 2}>
          <Defs>
            <RadialGradient id="ember" cx="50%" cy="50%" r="50%">
              <Stop offset="0.38" stopColor="#ffc83d" stopOpacity={0.6} />
              <Stop offset="0.56" stopColor="#ff5a1f" stopOpacity={0.45} />
              <Stop offset="0.72" stopColor="#ff5a1f" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#ember)" />
        </Svg>
      </Animated.View>
      {Array.from({ length: FLAMES }, (_, i) => (
        <Tongue key={i} i={i} t={t} r={r} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  spoke: { position: 'absolute', width: 0, height: 0, left: '50%', top: '50%' },
});
