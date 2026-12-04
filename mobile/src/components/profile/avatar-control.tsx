import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet, Text } from 'react-native';

import { CameraIcon } from '@/components/icons';
import { api, errorText } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { User } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

const MAX_BYTES = 8 * 1024 * 1024;

/** Botão de câmera sobre a foto (ImageControl do web): escolher da galeria ou remover. */
export function AvatarControl({ hasImage }: { hasImage: boolean }) {
  const c = usePalette();
  const qc = useQueryClient();
  const { setUser } = useSession();
  const [pending, setPending] = useState(false);

  async function run(call: () => Promise<unknown>) {
    setPending(true);
    try {
      await call();
      const { data } = await api<{ data: User }>('/me');
      setUser(data);
      void qc.invalidateQueries({ queryKey: ['profile'] });
    } catch (e) {
      Alert.alert('Não deu certo', errorText(e, 'image'));
    } finally {
      setPending(false);
    }
  }

  async function pick() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      Alert.alert('Imagem grande demais', 'A imagem pode ter no máximo 8 MB.');
      return;
    }
    const type = asset.mimeType ?? 'image/jpeg';
    const body = new FormData();
    // No React Native o arquivo vai como { uri, name, type }.
    body.append('image', { uri: asset.uri, name: asset.fileName ?? `avatar.${type.split('/')[1] ?? 'jpg'}`, type } as unknown as Blob);
    await run(() => api('/me/avatar', { body }));
  }

  const remove = () => run(() => api('/me/avatar', { method: 'DELETE' }));

  const open = () => {
    if (!hasImage) return void pick();
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Escolher outra foto', 'Remover foto', 'Cancelar'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (i) => (i === 0 ? void pick() : i === 1 ? void remove() : undefined),
      );
    } else {
      Alert.alert('Foto de perfil', undefined, [
        { text: 'Escolher outra foto', onPress: () => void pick() },
        { text: 'Remover foto', style: 'destructive', onPress: () => void remove() },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  };

  return (
    <Pressable
      onPress={open}
      disabled={pending}
      accessibilityRole="button"
      accessibilityLabel="Trocar foto de perfil"
      hitSlop={6}
      style={[styles.chip, { backgroundColor: fixed.lime, borderColor: c.ink, opacity: pending ? 0.6 : 1 }]}>
      {pending ? <Text style={styles.dots}>…</Text> : <CameraIcon color="#0a0a0a" />}
    </Pressable>
  );
}

/** Para posicionar sobre o canto do avatar. */
export const avatarControlSize = 36;

const styles = StyleSheet.create({
  chip: {
    width: avatarControlSize,
    height: avatarControlSize,
    borderRadius: avatarControlSize / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { fontFamily: fonts.extrabold, color: '#0a0a0a' },
});
