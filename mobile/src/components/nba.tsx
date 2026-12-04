// Logos dos times e fotos dos jogadores, do CDN da ESPN (TeamLogo e PlayerPhoto do web).
// Se a imagem não carregar, aparecem a sigla ou as iniciais.
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { onTeamAccent, playerPhotoUrl, teamAccent, teamLogoUrl } from '@/lib/games';
import type { Team } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

export function TeamLogo({ team, size = 24 }: { team: Pick<Team, 'tricode'>; size?: number }) {
  const c = usePalette();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.34, color: c.fg }}>{team.tricode}</Text>
      </View>
    );
  }
  return (
    <Image
      source={teamLogoUrl(team.tricode, size)}
      style={{ width: size, height: size }}
      contentFit="contain"
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
      cachePolicy="memory-disk"
    />
  );
}

/** Foto do jogador num círculo com a cor do time. */
export function PlayerPhoto({
  id,
  name,
  team,
  size = 40,
  border = true,
}: {
  id: number;
  name: string;
  team?: Pick<Team, 'primary_color' | 'secondary_color'> | null;
  size?: number;
  border?: boolean;
}) {
  const c = usePalette();
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View
      style={[
        styles.photo,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: team ? teamAccent(team) : c.surface,
          borderWidth: border ? 2 : 0,
          borderColor: c.ink,
        },
      ]}>
      {failed ? (
        <Text style={{ fontFamily: fonts.display, fontSize: size * 0.36, color: team ? onTeamAccent(team) : c.fg, alignSelf: 'center' }}>
          {initials}
        </Text>
      ) : (
        <Image
          source={playerPhotoUrl(id, size)}
          style={{ height: size * 1.25, width: size * 1.25 * (1040 / 760), marginBottom: -size * 0.14 }}
          contentFit="cover"
          onError={() => setFailed(true)}
          cachePolicy="memory-disk"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
});
