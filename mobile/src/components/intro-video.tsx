import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from 'react-native';

const INTRO = require('@/assets/videos/intro.mp4');
// Se o primeiro quadro não aparecer nesse tempo (vídeo com problema), o app segue sem a abertura.
const FIRST_FRAME_TIMEOUT_MS = 3_000;
const FADE_MS = 350;

type Props = {
  /** O vídeo já está na tela: dá para tirar a tela de abertura nativa sem piscar. */
  onVisible: () => void;
  /** A abertura acabou (fim do vídeo, toque para pular, erro ou "Reduzir movimento"). */
  onDone: () => void;
};

/**
 * Animação de abertura: o vídeo da bola, sem som, a cada vez que o app é aberto.
 * Fica por cima da navegação, que vai carregando por baixo. Um toque pula.
 */
export function IntroVideo({ onVisible, onDone }: Props) {
  const [opacity] = useState(() => new Animated.Value(1));
  const finished = useRef(false);
  const visible = useRef(false);

  const player = useVideoPlayer(INTRO, (p) => {
    p.muted = true;
    p.loop = false;
    // Sem som e sem interromper a música ou o podcast de quem abriu o app.
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  const showOnce = useCallback(() => {
    if (visible.current) return;
    visible.current = true;
    onVisible();
  }, [onVisible]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    showOnce();
    Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start(() => onDone());
  }, [onDone, opacity, showOnce]);

  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') finish();
  });

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!cancelled && reduce) finish();
    });
    const timeout = setTimeout(() => {
      if (!visible.current) finish();
    }, FIRST_FRAME_TIMEOUT_MS);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [finish]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity }]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={finish}
        accessibilityRole="button"
        accessibilityLabel="Pular abertura">
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          // O arquivo é 1280 × 720 (horizontal). Ampliado para preencher a tela em pé, fica borrado e corta a
          // tabela; por isso aparece inteiro, nítido, sobre o preto. Tela cheia precisa de uma versão vertical.
          contentFit="contain"
          nativeControls={false}
          allowsPictureInPicture={false}
          onFirstFrameRender={showOnce}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: '#000000', zIndex: 10 },
});
