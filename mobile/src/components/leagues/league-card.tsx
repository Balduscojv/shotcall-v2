import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LeagueCrest } from '@/components/profile/trophy-shelf';
import { Slab } from '@/components/slab';
import { Pill } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { to } from '@/lib/links';
import { competitionLabel, leagueRoleLabel } from '@/lib/labels';
import type { ProfileLeague, PublicLeague } from '@/lib/types';
import { fixed, fonts, hardShadow, usePalette } from '@/theme';

/**
 * Card de liga (LeagueCard do web): escudo, lotação, papel e posição. Em "Minhas ligas" e no perfil.
 * Sem `linked`, não abre (liga privada no perfil de outra pessoa).
 */
export function LeagueCard({ league, linked = true }: { league: ProfileLeague; linked?: boolean }) {
  const c = usePalette();
  const d = hardShadow.md;
  return (
    <Pressable
      disabled={!linked}
      onPress={() => router.push(to.league(league.slug))}
      accessibilityRole={linked ? 'button' : undefined}
      style={{ marginRight: d, marginBottom: d }}>
      {({ pressed }) => (
        <>
          <View style={[styles.shadow, { top: d, left: d, right: -d, bottom: -d, backgroundColor: c.ink }]} />
          <View
            style={[
              styles.card,
              { backgroundColor: c.panel, borderColor: c.ink },
              pressed && { transform: [{ translateX: d / 2 }, { translateY: d / 2 }] },
            ]}>
            <LeagueCrest name={league.name} color={league.color} />
            <View style={styles.body}>
              <View style={styles.top}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.name, { color: c.fg }]} numberOfLines={1}>
                    {league.name}
                  </Text>
                  <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
                    {league.is_global
                      ? `${league.members_count.toLocaleString('pt-BR')} jogadores`
                      : `${league.members_count} de ${league.max_members} membros`}
                    {league.role && !league.is_global ? ` · ${leagueRoleLabel[league.role]}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.rank, { color: c.fg }]}>{league.rank ? `${league.rank}º` : '—'}</Text>
                  <Text style={[styles.rankLabel, { color: c.subtle }]}>posição</Text>
                </View>
              </View>
              <View style={styles.pills}>
                {league.competitions.map((comp) => (
                  <Pill key={comp}>{competitionLabel[comp]}</Pill>
                ))}
                {league.finished ? (
                  <Pill bg={fixed.yellow} fg="#0a0a0a">
                    Encerrada
                  </Pill>
                ) : null}
                {league.privacy === 'PRIVATE' ? (
                  <Pill bg="transparent" border={c.surface} fg={c.muted}>
                    Privada
                  </Pill>
                ) : null}
              </View>
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

/** Liga pública na busca, com "Entrar". */
export function PublicLeagueRow({ league }: { league: PublicLeague }) {
  const c = usePalette();
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const full = league.members_count >= league.max_members;

  async function join() {
    setPending(true);
    setError(null);
    try {
      await api(`/leagues/${league.slug}/join`, { method: 'POST' });
      void qc.invalidateQueries({ queryKey: ['leagues'] });
      router.push(to.league(league.slug));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={[styles.row, { backgroundColor: c.panel }]}>
      <Pressable onPress={() => router.push(to.league(league.slug))} style={styles.rowWho} accessibilityRole="link">
        <LeagueCrest name={league.name} color={league.color} width={38} height={42} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.name, { color: c.fg, fontSize: 15 }]} numberOfLines={1}>
            {league.name}
          </Text>
          <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
            {league.members_count} de {league.max_members} · {league.competitions.map((x) => competitionLabel[x]).join(' + ')}
          </Text>
        </View>
      </Pressable>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        {league.is_member ? (
          <Text style={[styles.status, { color: c.good }]}>Você está nela</Text>
        ) : full ? (
          <Text style={[styles.status, { color: c.subtle }]}>Cheia</Text>
        ) : (
          <Pressable
            onPress={join}
            disabled={pending}
            accessibilityRole="button"
            style={[styles.join, { backgroundColor: c.brand, borderColor: c.ink, opacity: pending ? 0.6 : 1 }]}>
            <Text style={{ fontFamily: fonts.extrabold, fontSize: 13, color: c.onBrand }}>{pending ? 'Entrando…' : 'Entrar'}</Text>
          </Pressable>
        )}
        {error ? <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: c.danger, maxWidth: 140 }}>{error}</Text> : null}
      </View>
    </View>
  );
}

/** Cartão de seção com título (as caixas "Entrar com código", "Ligas públicas", "Convidar"). */
export function Box({ title, children }: { title: string; children: React.ReactNode }) {
  const c = usePalette();
  return (
    <Slab radius={24} faceStyle={styles.box}>
      <Text style={[styles.boxTitle, { color: c.fg }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </Slab>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', borderRadius: 18 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 3, borderRadius: 18, padding: 14 },
  body: { flex: 1, minWidth: 0, gap: 8 },
  top: { flexDirection: 'row', gap: 10 },
  name: { fontFamily: fonts.extrabold, fontSize: 17 },
  meta: { fontFamily: fonts.semibold, fontSize: 13 },
  rank: { fontFamily: fonts.score, fontSize: 28, lineHeight: 30 },
  rankLabel: { fontFamily: fonts.sans, fontSize: 11 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, padding: 10 },
  rowWho: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  status: { fontFamily: fonts.extrabold, fontSize: 13 },
  join: { height: 38, borderWidth: 2, borderRadius: 999, paddingHorizontal: 16, justifyContent: 'center' },
  box: { padding: 18, gap: 12 },
  boxTitle: { fontFamily: fonts.display, fontSize: 19 },
});
