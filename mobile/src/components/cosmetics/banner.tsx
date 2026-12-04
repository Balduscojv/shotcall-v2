import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Pattern, Rect, Stop } from 'react-native-svg';

import { bannerLook, gold } from '@/lib/cosmetics';
import type { CosmeticLook } from '@/lib/types';
import { usePalette } from '@/theme';

/** Trama diagonal em X (repeating-linear-gradient 45° e -45°, traço de 2px a cada 24px). */
function Weave({ base, line, goldSweep }: { base: string; line: string; goldSweep?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <Pattern id={`${id}a`} patternUnits="userSpaceOnUse" width="24" height="24" patternTransform="rotate(45)">
          <Rect x="0" y="0" width="2" height="24" fill={line} />
        </Pattern>
        <Pattern id={`${id}b`} patternUnits="userSpaceOnUse" width="24" height="24" patternTransform="rotate(-45)">
          <Rect x="0" y="0" width="2" height="24" fill={line} />
        </Pattern>
        {goldSweep ? (
          // Ouro escovado do Exclusivo (banner-legendary).
          <LinearGradient id={`${id}g`} x1="0" y1="0.2" x2="1" y2="0.8">
            <Stop offset="0" stopColor="#3d2b06" />
            <Stop offset="0.35" stopColor={gold.deep} />
            <Stop offset="0.55" stopColor={gold.mid} />
            <Stop offset="1" stopColor="#4a3407" />
          </LinearGradient>
        ) : null}
      </Defs>
      <Rect width="100%" height="100%" fill={goldSweep ? `url(#${id}g)` : base} />
      <Rect width="100%" height="100%" fill={`url(#${id}a)`} />
      <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
    </Svg>
  );
}

/**
 * Banner do perfil (ProfileHeader do web): o prêmio em uso, ou a grade da quadra quando não há nenhum.
 * As imagens são 1200 × 280; no celular as laterais cortam e o centro sempre aparece.
 */
export function ProfileBanner({ item, height }: { item: CosmeticLook | null | undefined; height: number }) {
  const c = usePalette();
  const look = bannerLook(item);

  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: c.court }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {!look ? (
        <Weave base={c.court} line={c.fenceLine} />
      ) : look.kind === 'image' ? (
        <Image
          source={look.source}
          style={[StyleSheet.absoluteFill, { backgroundColor: look.fallback }]}
          contentFit="cover"
          contentPosition="center"
          transition={200}
        />
      ) : (
        <Weave base={look.base} line={look.line} goldSweep={look.goldSweep} />
      )}
    </View>
  );
}
