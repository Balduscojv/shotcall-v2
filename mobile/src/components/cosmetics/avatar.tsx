import { Image } from 'expo-image';
import { useId, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { assetUrl } from '@/lib/api';
import { frameLook, gold, type DrawnFrame } from '@/lib/cosmetics';
import type { User } from '@/lib/types';
import { fonts, usePalette, type Palette } from '@/theme';

import { ReaperArt } from './frame-art';

/** Tamanho total (S) e largura do aro (b), como os sizes do Avatar do web no celular. */
const sizes = {
  xs: { S: 36, b: 3, font: 14 },
  sm: { S: 44, b: 3, font: 16 },
  md: { S: 64, b: 4, font: 20 },
  lg: { S: 96, b: 6, font: 30 },
} as const;

export type AvatarSize = keyof typeof sizes;

/** Tamanhos em que a arte da moldura (capuz, foice) aparece. Nos pequenos fica só o aro. */
const withArt: AvatarSize[] = ['md', 'lg'];

// Folga em volta do SVG do aro, para os contornos que ficam por fora (box-shadow do web).
const P = 5;

type AvatarUser = Pick<User, 'name' | 'avatar_url' | 'equipped'>;

/** Foto de perfil com a moldura-prêmio em uso (Avatar do web). Sem foto, as iniciais. */
export function Avatar({ user, size = 'md' }: { user: AvatarUser; size?: AvatarSize }) {
  const c = usePalette();
  const { S, b, font } = sizes[size];
  const frame = user.equipped?.frame;
  const look = frameLook(frame, c.surface);
  const photo = assetUrl(user.avatar_url);
  const inner = S - 2 * b;
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  const art = withArt.includes(size) && look.kind === 'drawn' && look.frame === 'reaper';

  return (
    <View style={{ width: S, height: S }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View
        style={[
          styles.photo,
          { left: b, top: b, width: inner, height: inner, borderRadius: inner / 2, backgroundColor: c.surface },
        ]}>
        {photo ? (
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Text style={{ fontFamily: fonts.display, fontSize: font, color: c.fg }}>{initials || '?'}</Text>
        )}
      </View>
      <Svg
        width={S + 2 * P}
        height={S + 2 * P}
        style={{ position: 'absolute', left: -P, top: -P }}
        pointerEvents="none">
        {look.kind === 'color' ? (
          <Circle cx={S / 2 + P} cy={S / 2 + P} r={(S - b) / 2} stroke={look.color} strokeWidth={b} fill="none" />
        ) : (
          <DrawnRing frame={look.frame} S={S} b={b} c={c} />
        )}
      </Svg>
      {art ? <ReaperArt left={b} top={b} photo={inner} /> : null}
    </View>
  );
}

// ---------- Geometria dos aros ----------

/** Ponto no círculo: ângulo em graus a partir do topo, no sentido horário (como o conic-gradient). */
function pt(C: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.sin(a)).toFixed(2)} ${(C - r * Math.cos(a)).toFixed(2)}`;
}

/** Arco de `from` a `to` graus no raio r (para desenhar com stroke). */
function arc(C: number, r: number, from: number, to: number) {
  const large = to - from > 180 ? 1 : 0;
  return `M ${pt(C, r, from)} A ${r} ${r} 0 ${large} 1 ${pt(C, r, to)}`;
}

/** Contornos de tinta por fora e por dentro do aro (box-shadow 0 0 0 1.5px e inset no web). */
function InkEdges({ C, S, b, ink }: { C: number; S: number; b: number; ink: string }) {
  return (
    <>
      <Circle cx={C} cy={C} r={S / 2 + 0.75} stroke={ink} strokeWidth={1.5} fill="none" />
      <Circle cx={C} cy={C} r={S / 2 - b - 0.75} stroke={ink} strokeWidth={1.5} fill="none" />
    </>
  );
}

function DrawnRing({ frame, S, b, c }: { frame: DrawnFrame; S: number; b: number; c: Palette }) {
  const id = useId().replace(/:/g, '');
  const C = S / 2 + P;
  const rm = (S - b) / 2;
  const rOut = S / 2;
  const rIn = S / 2 - b;
  const annulus = `M ${C - rOut} ${C} a ${rOut} ${rOut} 0 1 0 ${2 * rOut} 0 a ${rOut} ${rOut} 0 1 0 ${-2 * rOut} 0 Z M ${C - rIn} ${C} a ${rIn} ${rIn} 0 1 0 ${2 * rIn} 0 a ${rIn} ${rIn} 0 1 0 ${-2 * rIn} 0 Z`;
  const clip = (children: ReactNode) => (
    <>
      <Defs>
        <ClipPath id={`${id}clip`}>
          <Path d={annulus} clipRule="evenodd" />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id}clip)`}>{children}</G>
    </>
  );

  switch (frame) {
    // Aro Laranja: couro de bola, costuras retas nos quatro pontos cardeais e duas curvas perto do topo e da base.
    case 'ball':
      return (
        <>
          <Defs>
            <RadialGradient id={`${id}g`} cx={C} cy={C} r={rOut} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ff8a4c" />
              <Stop offset="0.6" stopColor="#ff5a1f" />
              <Stop offset="1" stopColor="#c9400c" />
            </RadialGradient>
          </Defs>
          <Circle cx={C} cy={C} r={rm} stroke={`url(#${id}g)`} strokeWidth={b} fill="none" />
          {clip(
            <>
              {[0, 90, 180, 270].map((a) => (
                <Path key={a} d={arc(C, rm, a - 1.5, a + 1.5)} stroke={c.ink} strokeWidth={b + 1} fill="none" />
              ))}
              <Circle cx={P + 1.4 * S} cy={C} r={0.8384 * S} stroke={c.ink} strokeWidth={Math.max(1, 0.024 * S)} fill="none" />
              <Circle cx={P - 0.4 * S} cy={C} r={0.8384 * S} stroke={c.ink} strokeWidth={Math.max(1, 0.024 * S)} fill="none" />
            </>,
          )}
          <InkEdges C={C} S={S} b={b} ink={c.ink} />
        </>
      );

    // Parquet: anéis de madeira seguindo o aro, juntas a cada 30° e brilho de verniz em cima.
    case 'parquet': {
      const wood = ['#d49a55', '#d49a55', '#d49a55', '#b97b3a', '#b97b3a', '#dcaa6a', '#dcaa6a', '#dcaa6a', '#c98d4a', '#c98d4a'];
      const step = 0.5;
      const rings = [];
      for (let r = rIn + step / 2, i = 0; r < rOut; r += step, i++) {
        rings.push(<Circle key={r} cx={C} cy={C} r={r} stroke={wood[i % wood.length]} strokeWidth={step + 0.05} fill="none" />);
      }
      return (
        <>
          <Defs>
            <LinearGradient id={`${id}sheen`} x1="0.35" y1="0" x2="0.6" y2="0.55">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
              <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {rings}
          {Array.from({ length: 12 }, (_, k) => 8 + k * 30).map((a) => (
            <Path key={a} d={arc(C, rm, a, a + 1.2)} stroke="rgba(10, 10, 10, 0.45)" strokeWidth={b} fill="none" />
          ))}
          <Circle cx={C} cy={C} r={rm} stroke={`url(#${id}sheen)`} strokeWidth={b} fill="none" />
          <InkEdges C={C} S={S} b={b} ink={c.ink} />
        </>
      );
    }

    // Garrafão: pintura azul, linha branca por fora e as marcações do lance livre dos dois lados.
    case 'paint': {
      const ticks = [70.5, 82.5, 94.5, 106.5, 250.5, 262.5, 274.5, 286.5];
      return (
        <>
          <Defs>
            <LinearGradient id={`${id}blue`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#2456c9" />
              <Stop offset="1" stopColor="#1b3f99" />
            </LinearGradient>
          </Defs>
          <Circle cx={C} cy={C} r={rm} stroke={`url(#${id}blue)`} strokeWidth={b} fill="none" />
          {ticks.map((a) => (
            <Path key={a} d={arc(C, rm, a, a + 3)} stroke={c.paper} strokeWidth={b} fill="none" />
          ))}
          <Circle cx={C} cy={C} r={rOut + 0.75} stroke={c.paper} strokeWidth={1.5} fill="none" />
          <Circle cx={C} cy={C} r={rOut + 2.25} stroke={c.ink} strokeWidth={1.5} fill="none" />
          <Circle cx={C} cy={C} r={rIn - 0.75} stroke={c.ink} strokeWidth={1.5} fill="none" />
        </>
      );
    }

    // Pódio da Temporada: três terços, ouro, prata e bronze, separados por tinta.
    case 'podium': {
      const parts: [number, number, string][] = [
        [0, 118, '#ffc83d'],
        [118, 122, c.ink],
        [122, 238, '#c9d1dc'],
        [238, 242, c.ink],
        [242, 358, '#d9822b'],
        [358, 360, c.ink],
      ];
      return (
        <>
          {parts.map(([from, to, color]) => (
            <Path key={from} d={arc(C, rm, from - 60, to - 60)} stroke={color} strokeWidth={b} fill="none" />
          ))}
          <InkEdges C={C} S={S} b={b} ink={c.ink} />
        </>
      );
    }

    // Capuz do Ceifador: aro de tecido escuro, brilho violeta por fora e filete dourado por dentro.
    case 'reaper':
      return (
        <>
          <Circle cx={C} cy={C} r={rOut + 2} stroke="rgba(139, 92, 246, 0.55)" strokeWidth={3} fill="none" />
          <Circle cx={C} cy={C} r={rm} stroke="#1d1826" strokeWidth={b} fill="none" />
          <Circle cx={C} cy={C} r={rOut + 0.75} stroke={c.ink} strokeWidth={1.5} fill="none" />
          <Circle cx={C} cy={C} r={rIn + 0.75} stroke={gold.mid} strokeWidth={1.5} fill="none" />
        </>
      );
  }
}

const styles = StyleSheet.create({
  photo: { position: 'absolute', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
