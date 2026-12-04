import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { api, errorText } from '@/lib/api';
import { fonts, usePalette } from '@/theme';

/** Entrar, sair ou excluir liga (LeagueActionButton do web), com confirmação nativa e erro embaixo. */
export function LeagueAction({
  slug,
  action,
  label,
  confirm,
  variant = 'primary',
  onDone,
}: {
  slug: string;
  action: 'join' | 'leave' | 'delete';
  label: string;
  confirm?: [string, string];
  variant?: 'primary' | 'secondary' | 'danger';
  onDone: () => void;
}) {
  const c = usePalette();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    try {
      if (action === 'delete') await api(`/leagues/${slug}`, { method: 'DELETE' });
      else await api(`/leagues/${slug}/${action}`, { method: 'POST' });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(false);
    }
  }

  const press = () =>
    confirm
      ? Alert.alert(confirm[0], confirm[1], [
          { text: 'Cancelar', style: 'cancel' },
          { text: label, style: action === 'join' ? 'default' : 'destructive', onPress: () => void run() },
        ])
      : void run();

  return (
    <View style={styles.wrap}>
      <BrandButton label={label} variant={variant} size="md" onPress={press} loading={pending} />
      {error ? <Text style={[styles.error, { color: c.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  error: { fontFamily: fonts.bold, fontSize: 13 },
});
