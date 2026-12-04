import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AuthAlert, AuthCard } from '@/components/auth-card';
import { BrandButton } from '@/components/brand-button';
import { Field } from '@/components/field';
import { api, ApiError } from '@/lib/api';
import { fonts, usePalette } from '@/theme';

/**
 * Esqueci a senha (web: /esqueci-senha). Pede o link por e-mail; a senha nova é criada na página
 * do link, que abre no navegador do celular.
 */
export default function ForgotPasswordScreen() {
  const c = usePalette();
  const email = useRef('');
  const [error, setError] = useState<ApiError | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const { message } = await api<{ message: string }>('/auth/forgot-password', { body: { email: email.current.trim() } });
      setSent(message);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Algo deu errado.'));
    } finally {
      setPending(false);
    }
  }

  const fieldErrors = error && Object.keys(error.errors).length > 0;

  return (
    <AuthCard title="ESQUECI A SENHA" lead="Mande seu e-mail e chega um link para criar uma senha nova. Serve também para quem entrou com o Google.">
      {sent ? <AuthAlert ok>{sent}</AuthAlert> : null}
      {error && !fieldErrors ? <AuthAlert>{error.message}</AuthAlert> : null}

      <Field
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        returnKeyType="send"
        editable={!pending}
        onChangeText={(t) => (email.current = t)}
        onSubmitEditing={() => void submit()}
        error={error?.field('email')}
      />
      <BrandButton label={pending ? 'Enviando…' : sent ? 'Mandar de novo' : 'Mandar o link'} onPress={() => void submit()} loading={pending} />

      <Text style={[styles.footer, { color: c.muted }]}>
        Lembrou?{' '}
        <Text style={[styles.strong, { color: c.good }]} onPress={() => router.back()} accessibilityRole="link">
          Voltar para entrar
        </Text>
      </Text>
    </AuthCard>
  );
}

const styles = StyleSheet.create({
  footer: { fontFamily: fonts.sans, fontSize: 15, textAlign: 'center' },
  strong: { fontFamily: fonts.extrabold },
});
