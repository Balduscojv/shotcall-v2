import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { LeagueCrest } from '@/components/profile/trophy-shelf';
import { Slab } from '@/components/slab';
import { TextField } from '@/components/text-field';
import { api, ApiError, type FieldErrors } from '@/lib/api';
import { to } from '@/lib/links';
import { competitionLabel, crestColors } from '@/lib/labels';
import type { Competition, League, LeaguePrivacy } from '@/lib/types';
import { fixed, fonts, usePalette } from '@/theme';

type Values = Pick<League, 'name' | 'color' | 'description' | 'privacy' | 'competitions'> & { slug: string };

/** Criar ou editar liga (LeagueForm do web), com o escudo atualizando em cima. */
export function LeagueForm({ league }: { league?: Values }) {
  const c = usePalette();
  const qc = useQueryClient();
  const editing = Boolean(league);
  const [name, setName] = useState(league?.name ?? '');
  const [description, setDescription] = useState(league?.description ?? '');
  const [color, setColor] = useState(league?.color ?? crestColors[2]);
  const [privacy, setPrivacy] = useState<LeaguePrivacy>(league?.privacy ?? 'PRIVATE');
  const [competitions, setCompetitions] = useState<Competition[]>(league?.competitions ?? ['FANTASY', 'SHOTCALL']);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const toggle = (x: Competition) => setCompetitions((list) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]));
  const fieldError = (n: string) => errors[n]?.[0] ?? Object.entries(errors).find(([k]) => k.startsWith(`${n}.`))?.[1][0];

  async function submit() {
    setPending(true);
    setErrors({});
    setMessage(null);
    try {
      const { data } = await api<{ data: League }>(editing ? `/leagues/${league!.slug}` : '/leagues', {
        method: editing ? 'PATCH' : 'POST',
        body: { name, description, color, privacy, competitions },
      });
      void qc.invalidateQueries({ queryKey: ['leagues'] });
      void qc.invalidateQueries({ queryKey: ['league', data.slug] });
      if (editing) router.back();
      else router.replace(to.league(data.slug));
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.errors);
        setMessage(e.field('league') ?? (Object.keys(e.errors).length ? null : e.message));
      } else {
        setMessage('Não deu certo.');
      }
    } finally {
      setPending(false);
    }
  }

  const option = (active: boolean, onPress: () => void, title: string, hint: string, key: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
      style={[styles.option, active ? { borderColor: fixed.lime, backgroundColor: c.panel } : { borderColor: c.surface }]}>
      <Text style={[styles.optTitle, { color: c.fg }]}>{title}</Text>
      <Text style={[styles.small, { color: c.muted }]}>{hint}</Text>
    </Pressable>
  );

  return (
    <View style={styles.gap22}>
      <Slab radius={24} faceStyle={styles.preview}>
        <LeagueCrest name={name || 'Sua liga'} color={color} width={78} height={86} />
        <Text style={[styles.previewName, { color: c.fg }]}>{(name || 'Sua liga').toUpperCase()}</Text>
        <Text style={[styles.small, { color: c.muted }]}>{privacy === 'PRIVATE' ? 'Privada' : 'Pública'} · até 20 membros</Text>
      </Slab>

      {message ? <Text style={[styles.alert, { color: c.danger, borderColor: c.danger }]}>{message}</Text> : null}

      <TextField label="Nome da liga" value={name} onChangeText={setName} maxLength={40} placeholder="Liga do Rachão" error={fieldError('name')} />
      <TextField
        label="Descrição (opcional)"
        value={description ?? ''}
        onChangeText={setDescription}
        maxLength={200}
        multiline
        placeholder="Quem perder paga o churrasco."
        hint={`${(description ?? '').length} de 200`}
        error={fieldError('description')}
      />

      <View style={styles.gap8}>
        <Text style={[styles.label, { color: c.muted }]}>Cor do escudo</Text>
        <View style={styles.colors}>
          {crestColors.map((x) => (
            <Pressable
              key={x}
              onPress={() => setColor(x)}
              accessibilityRole="radio"
              accessibilityState={{ selected: color === x }}
              accessibilityLabel={x}
              style={[styles.colorRing, { borderColor: color === x ? c.fg : 'transparent' }]}>
              <View style={[styles.color, { backgroundColor: x, borderColor: c.ink }]} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.gap8}>
        <Text style={[styles.label, { color: c.muted }]}>Quem pode entrar</Text>
        {option(privacy === 'PRIVATE', () => setPrivacy('PRIVATE'), 'Privada', 'Só com o código ou o link de convite.', 'p')}
        {option(privacy === 'PUBLIC', () => setPrivacy('PUBLIC'), 'Pública', 'Aparece na busca; qualquer um entra.', 'u')}
      </View>

      <View style={styles.gap8}>
        <Text style={[styles.label, { color: c.muted }]}>O que a liga disputa</Text>
        {option(competitions.includes('FANTASY'), () => toggle('FANTASY'), competitionLabel.FANTASY, 'Ranking do time e do patrimônio.', 'f')}
        {option(competitions.includes('SHOTCALL'), () => toggle('SHOTCALL'), competitionLabel.SHOTCALL, 'Ranking dos pontos de palpites.', 's')}
        {fieldError('competitions') ? <Text style={[styles.small, { color: c.danger, fontFamily: fonts.bold }]}>{fieldError('competitions')}</Text> : null}
      </View>

      <BrandButton label={pending ? 'Salvando…' : editing ? 'Salvar' : 'Criar liga'} onPress={submit} loading={pending} />
    </View>
  );
}

const styles = StyleSheet.create({
  gap8: { gap: 8 },
  gap22: { gap: 22 },
  preview: { alignItems: 'center', gap: 8, padding: 20 },
  previewName: { fontFamily: fonts.display, fontSize: 18, textAlign: 'center' },
  small: { fontFamily: fonts.sans, fontSize: 13 },
  label: { fontFamily: fonts.bold, fontSize: 14 },
  alert: { fontFamily: fonts.bold, fontSize: 14, borderWidth: 2, borderRadius: 14, padding: 12 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  colorRing: { borderWidth: 3, borderRadius: 30, padding: 2 },
  color: { width: 40, height: 40, borderRadius: 20, borderWidth: 3 },
  option: { borderWidth: 2, borderRadius: 18, padding: 14, gap: 2 },
  optTitle: { fontFamily: fonts.extrabold, fontSize: 15 },
});
