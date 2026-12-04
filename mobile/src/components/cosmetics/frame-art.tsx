import { useId } from 'react';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

// Desenho copiado de web/src/components/cosmetics/FrameArt.tsx. Unidades do viewBox: a foto ocupa 0..100.
const BOX = { left: -18, top: -32, width: 136, height: 144 };

const HOOD =
  'M -14 104 C -17 78, -12 44, 4 18 C 14 2, 28 -12, 44 -20 C 56 -26, 70 -30, 82 -27 C 74 -24, 70 -19, 72 -12 ' +
  'C 86 2, 101 24, 107 52 C 111 72, 112 90, 114 104 C 100 109, 88 103, 76 108 C 64 103, 52 110, 40 105 ' +
  'C 28 110, 14 103, -14 104 Z M 6 52 A 44 44 0 1 0 94 52 A 44 44 0 1 0 6 52 Z';

/**
 * Capuz do Ceifador (Exclusivo): capuz escuro com o rosto vazado e filete dourado na abertura, e a foice
 * do lado direito com a lâmina por cima do capuz. Fica por cima do avatar, saindo do círculo.
 * `left`/`top` = canto da foto dentro do avatar; `photo` = diâmetro da foto.
 */
export function ReaperArt({ left, top, photo }: { left: number; top: number; photo: number }) {
  const id = useId().replace(/:/g, '');
  const k = photo / 100;

  return (
    <Svg
      pointerEvents="none"
      viewBox={`${BOX.left} ${BOX.top} ${BOX.width} ${BOX.height}`}
      width={BOX.width * k}
      height={BOX.height * k}
      style={{ position: 'absolute', left: left + BOX.left * k, top: top + BOX.top * k }}>
      <Defs>
        <LinearGradient id={`${id}cloth`} x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor="#3a3148" />
          <Stop offset="0.45" stopColor="#1d1826" />
          <Stop offset="1" stopColor="#0c0a11" />
        </LinearGradient>
        <LinearGradient id={`${id}sheen`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.12" />
          <Stop offset="0.3" stopColor="#ffffff" stopOpacity="0" />
          <Stop offset="0.85" stopColor="#000000" stopOpacity="0.3" />
        </LinearGradient>
        <LinearGradient id={`${id}blade`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#f6f8fb" />
          <Stop offset="0.55" stopColor="#bcc3ce" />
          <Stop offset="1" stopColor="#6f7888" />
        </LinearGradient>
        <LinearGradient id={`${id}wood`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8a5c34" />
          <Stop offset="0.5" stopColor="#5e3d20" />
          <Stop offset="1" stopColor="#3a2411" />
        </LinearGradient>
      </Defs>

      {/* Capuz, com o brilho violeta em volta (no web é um filtro; aqui, um traço largo por baixo). */}
      <Path fillRule="evenodd" fill="none" stroke="#8b5cf6" strokeOpacity={0.45} strokeWidth={6} strokeLinejoin="round" d={HOOD} />
      <Path fillRule="evenodd" fill={`url(#${id}cloth)`} stroke="#0a0a0a" strokeWidth={2.6} strokeLinejoin="round" d={HOOD} />
      <Path fillRule="evenodd" fill={`url(#${id}sheen)`} d={HOOD} />
      <G fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round">
        <Path d="M -4 82 C -5 58, 0 38, 12 20" />
        <Path d="M 4 102 C 1 92, 0 84, 2 74" />
        <Path d="M 104 84 C 104 62, 99 40, 88 22" />
        <Path d="M 52 -20 C 58 -14, 62 -8, 64 0" />
      </G>
      <Circle cx="50" cy="52" r="41" fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={6} />
      <Circle cx="50" cy="52" r="44" fill="none" stroke="#e6b325" strokeWidth={2.4} />
      <Circle cx="50" cy="52" r="45.8" fill="none" stroke="#0a0a0a" strokeWidth={1.3} />

      {/* Foice: cabo com anéis dourados, lâmina curva e encaixe dourado. */}
      <Line x1="103" y1="108" x2="95" y2="-16" stroke="#0a0a0a" strokeWidth={8.4} strokeLinecap="round" />
      <Line x1="103" y1="108" x2="95" y2="-16" stroke={`url(#${id}wood)`} strokeWidth={5} strokeLinecap="round" />
      <G stroke="#0a0a0a" strokeWidth={1.2} fill="#e6b325">
        <Rect x="94.4" y="20" width="7.6" height="4" rx="1" transform="rotate(-3.7 98.2 22)" />
        <Rect x="98" y="78" width="7.6" height="4" rx="1" transform="rotate(-3.7 101.8 80)" />
      </G>
      <Path
        fill={`url(#${id}blade)`}
        stroke="#0a0a0a"
        strokeWidth={2.2}
        strokeLinejoin="round"
        d="M 99 -22 C 76 -34, 40 -33, 14 -18 C 2 -11, -6 0, -9 12 C -1 -1, 12 -10, 28 -15 C 50 -21, 72 -18, 94 -8 Z"
      />
      <Path fill="none" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={1.3} strokeLinecap="round" d="M 91 -26 C 70 -32, 42 -30, 20 -19" />
      <Rect x="90.5" y="-22" width="9" height="9" rx="1.6" fill="#e6b325" stroke="#0a0a0a" strokeWidth={1.4} />
    </Svg>
  );
}
