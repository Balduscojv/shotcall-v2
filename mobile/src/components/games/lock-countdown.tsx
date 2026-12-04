import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fixed, fonts } from '@/theme';

const two = (n: number) => String(n).padStart(2, '0');

/**
 * Contagem até a trava ("02:24:12", "3d 11h"), LockCountdown do web. No zero chama `onZero`
 * (a tela busca os dados de novo e o formulário vira "travado").
 */
export function LockCountdown({
  lockAt,
  label = 'TRAVA EM',
  onZero,
  color = '#f6f4ee',
}: {
  lockAt: string;
  label?: string;
  onZero?: () => void;
  color?: string;
}) {
  const target = new Date(lockAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (now >= target && !fired.current) {
      fired.current = true;
      onZero?.();
    }
  }, [now, target, onZero]);

  const left = Math.max(0, Math.floor((target - now) / 1000));
  const days = Math.floor(left / 86400);
  const text =
    days > 0
      ? `${days}d ${two(Math.floor((left % 86400) / 3600))}h`
      : `${two(Math.floor(left / 3600))}:${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;

  return (
    <View style={styles.wrap} accessibilityRole="timer" accessibilityLabel={`${label} ${text}`}>
      <Text style={[styles.label, { color }]}>{label}</Text>
      <Text style={styles.time}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 1 },
  label: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1 },
  time: {
    fontFamily: fonts.score,
    fontSize: 28,
    lineHeight: 32,
    color: fixed.yellow,
    fontVariant: ['tabular-nums'],
    textShadowColor: '#0a0a0a',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0.1,
  },
});
