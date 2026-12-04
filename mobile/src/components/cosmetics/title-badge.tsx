import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { titleLook } from '@/lib/cosmetics';
import type { CosmeticLook } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Título-prêmio ao lado do @ (TitleBadge do web), levemente inclinado. */
export function TitleBadge({ title }: { title: CosmeticLook & { name: string } }) {
  const c = usePalette();
  const id = useId().replace(/:/g, '');
  const look = titleLook(title);
  const many = look.colors.length > 1;

  return (
    <View style={styles.wrap}>
      <View style={[styles.shadow, { backgroundColor: c.ink }]} />
      <View style={[styles.face, { borderColor: c.ink, backgroundColor: look.colors[0] }]}>
        {many ? (
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <LinearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="0">
                {look.colors.map((color, i) => (
                  <Stop key={i} offset={i / (look.colors.length - 1)} stopColor={color} />
                ))}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${id}t)`} />
          </Svg>
        ) : null}
        <Text style={[styles.label, { color: look.text }]}>{title.name.toUpperCase()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', marginRight: 3, marginBottom: 3, transform: [{ rotate: '-2deg' }] },
  shadow: { position: 'absolute', top: 3, left: 3, right: -3, bottom: -3, borderRadius: 7 },
  face: { borderWidth: 2, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
  label: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 0.5 },
});
