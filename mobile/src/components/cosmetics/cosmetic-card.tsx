import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { Avatar } from '@/components/cosmetics/avatar';
import { ProfileBanner } from '@/components/cosmetics/banner';
import { TitleBadge } from '@/components/cosmetics/title-badge';
import { api, errorText } from '@/lib/api';
import { rarityColor } from '@/lib/cosmetics';
import { formatDay, rarityLabel, slotLabel } from '@/lib/labels';
import { useSession } from '@/lib/session';
import type { Cosmetic, CosmeticSlot, LockedMission, Rarity, User } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

/** Prévia do prêmio: o banner, a moldura numa foto ou o título. */
function Preview({ cosmetic, who }: { cosmetic: Cosmetic; who: Pick<User, 'name' | 'avatar_url'> }) {
  const c = usePalette();
  if (cosmetic.slot === 'BANNER') {
    return (
      <View style={[styles.previewBox, { borderColor: c.ink }]}>
        <ProfileBanner item={cosmetic} height={76} />
      </View>
    );
  }
  return (
    <View style={[styles.previewBox, styles.previewCenter, { borderColor: c.ink, backgroundColor: c.court }]}>
      {cosmetic.slot === 'FRAME' ? (
        <Avatar user={{ ...who, equipped: { banner: null, title: null, frame: cosmetic } }} size="md" />
      ) : (
        <TitleBadge title={cosmetic} />
      )}
    </View>
  );
}

function RarityTag({ rarity }: { rarity: Rarity }) {
  const c = usePalette();
  return (
    <Text style={[styles.rarity, { backgroundColor: rarityColor[rarity], borderColor: c.ink }]}>{rarityLabel[rarity].toUpperCase()}</Text>
  );
}

/** Card de prêmio (CosmeticCard do web): prévia, raridade, nome, de onde veio e a ação embaixo. */
export function CosmeticCard({
  cosmetic,
  who,
  note,
  children,
}: {
  cosmetic: Cosmetic;
  who: Pick<User, 'name' | 'avatar_url'>;
  note?: string;
  children?: ReactNode;
}) {
  const c = usePalette();
  const footer = note ?? (cosmetic.reason && cosmetic.unlocked_at ? `${cosmetic.reason} · ${formatDay(cosmetic.unlocked_at)}` : null);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.panel, borderColor: cosmetic.equipped ? fixed.lime : c.ink },
      ]}>
      <Preview cosmetic={cosmetic} who={who} />
      <View style={styles.tags}>
        <RarityTag rarity={cosmetic.rarity} />
        {cosmetic.equipped ? (
          <Text style={[styles.flag, { color: c.good }]}>EM USO</Text>
        ) : cosmetic.secret ? (
          <Text style={[styles.flag, { color: c.subtle }]}>MISSÃO SECRETA</Text>
        ) : null}
      </View>
      <View style={styles.gap2}>
        <Text style={[styles.slot, { color: c.subtle }]}>{slotLabel[cosmetic.slot]}</Text>
        <Text style={[styles.name, { color: c.fg }]}>{cosmetic.name}</Text>
        {cosmetic.description ? <Text style={[styles.small, { color: c.muted }]}>{cosmetic.description}</Text> : null}
      </View>
      {footer ? <Text style={[styles.small, { color: c.subtle }]}>{footer}</Text> : null}
      {children}
    </View>
  );
}

/** Missão secreta ainda trancada: "???" com a dica vaga. */
export function LockedMissionCard({ mission }: { mission: LockedMission }) {
  const c = usePalette();
  return (
    <View style={[styles.card, styles.locked, { borderColor: c.surface }]}>
      <View style={[styles.previewBox, styles.previewCenter, { borderColor: c.ink, backgroundColor: c.court }]}>
        <Text style={[styles.qqq, { color: c.subtle }]}>???</Text>
      </View>
      <View style={styles.tags}>
        <RarityTag rarity={mission.rarity} />
        <Text style={[styles.flag, { color: c.subtle }]}>MISSÃO SECRETA</Text>
      </View>
      <View style={styles.gap2}>
        <Text style={[styles.slot, { color: c.subtle }]}>{slotLabel[mission.slot]}</Text>
        <Text style={[styles.name, { color: c.muted }]}>???</Text>
        {mission.hint ? <Text style={[styles.hint, { color: c.muted }]}>“{mission.hint}”</Text> : null}
      </View>
    </View>
  );
}

/** Usar um prêmio (key) ou tirar o que está em uso naquele tipo (key = null). */
export function EquipButton({ slot, cosmeticKey, label }: { slot: CosmeticSlot; cosmeticKey: string | null; label: string }) {
  const c = usePalette();
  const qc = useQueryClient();
  const { setUser } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    try {
      await api(`/me/cosmetics/${slot.toLowerCase()}`, { method: 'PUT', body: { key: cosmeticKey } });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void qc.invalidateQueries({ queryKey: ['awards'] });
      void qc.invalidateQueries({ queryKey: ['profile'] });
      // A moldura e o título aparecem em todo lugar: atualiza o usuário guardado no aparelho.
      const { data } = await api<{ data: User }>('/me');
      setUser(data);
    } catch (e) {
      setError(errorText(e, 'key'));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.gap6}>
      {cosmeticKey ? (
        <BrandButton label={label} size="md" onPress={run} loading={pending} />
      ) : (
        <Pressable onPress={run} disabled={pending} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.unequip, { color: c.muted }]}>{pending ? 'Salvando…' : label}</Text>
        </Pressable>
      )}
      {error ? <Text style={[styles.small, { color: c.danger, fontFamily: fonts.bold }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap2: { gap: 2 },
  gap6: { gap: 6 },
  card: { borderWidth: 3, borderRadius: 20, padding: 14, gap: 12 },
  locked: { borderStyle: 'dashed' },
  previewBox: { height: 80, borderWidth: 2, borderRadius: 14, overflow: 'hidden' },
  previewCenter: { alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rarity: {
    fontFamily: fonts.display,
    fontSize: 11,
    color: '#0a0a0a',
    borderWidth: 2,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  flag: { fontFamily: fonts.extrabold, fontSize: 12 },
  slot: { fontFamily: fonts.bold, fontSize: 13 },
  name: { fontFamily: fonts.extrabold, fontSize: 18 },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  hint: { fontFamily: fonts.semibold, fontStyle: 'italic', fontSize: 15 },
  qqq: { fontFamily: fonts.display, fontSize: 28, letterSpacing: 8 },
  unequip: { fontFamily: fonts.extrabold, fontSize: 14, textDecorationLine: 'underline' },
});
