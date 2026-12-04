import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AuthAlert, AuthCard } from '@/components/auth-card';
import { BrandButton } from '@/components/brand-button';
import { Field } from '@/components/field';
import { API_URL, ApiError, WEB_URL } from '@/lib/api';
import { useSession } from '@/lib/session';
import { fonts, usePalette } from '@/theme';

/** Criar conta (web: /criar-conta + RegisterForm). Cria e já entra, com token. */
export default function SignUpScreen() {
  const c = usePalette();
  const { signUp } = useSession();
  const form = useRef({ name: '', handle: '', email: '', password: '' });
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (API_URL) void fetch(`${API_URL}/up`).catch(() => undefined);
  }, []);

  async function submit() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const f = form.current;
      await signUp({ name: f.name.trim(), handle: f.handle.trim(), email: f.email.trim(), password: f.password });
      // O Stack.Protected leva para as abas.
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Algo deu errado.'));
      setPending(false);
    }
  }

  const fieldErrors = error && Object.keys(error.errors).length > 0;
  const openWeb = (path: string) => WEB_URL && void WebBrowser.openBrowserAsync(`${WEB_URL}${path}`);

  return (
    <AuthCard title="CRIAR CONTA" lead="Monte seu time, crave os palpites e chame a galera pra sua liga.">
      {error && !fieldErrors ? <AuthAlert>{error.message}</AuthAlert> : null}

      <Field label="Nome" placeholder="Como a galera te chama" autoComplete="name" returnKeyType="next" editable={!pending} onChangeText={(t) => (form.current.name = t)} error={error?.field('name')} />
      <Field
        label="Seu @ (letras, números e _)"
        placeholder="crava_tudo"
        autoComplete="username"
        autoCapitalize="none"
        returnKeyType="next"
        editable={!pending}
        onChangeText={(t) => (form.current.handle = t)}
        error={error?.field('handle')}
      />
      <Field
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        returnKeyType="next"
        editable={!pending}
        onChangeText={(t) => (form.current.email = t)}
        error={error?.field('email')}
      />
      <Field
        label="Senha (mínimo de 8 caracteres)"
        secureTextEntry
        autoComplete="new-password"
        autoCapitalize="none"
        returnKeyType="go"
        editable={!pending}
        onChangeText={(t) => (form.current.password = t)}
        onSubmitEditing={() => void submit()}
        error={error?.field('password')}
      />

      <BrandButton label={pending ? 'CRIANDO…' : 'BORA JOGAR'} variant="hype" onPress={() => void submit()} loading={pending} />

      {WEB_URL ? (
        <Text style={[styles.terms, { color: c.subtle }]}>
          Ao criar a conta, você concorda com os{' '}
          <Text style={styles.underline} onPress={() => openWeb('/termos')} accessibilityRole="link">
            termos de uso
          </Text>{' '}
          e a{' '}
          <Text style={styles.underline} onPress={() => openWeb('/privacidade')} accessibilityRole="link">
            política de privacidade
          </Text>
          .
        </Text>
      ) : null}

      <Text style={[styles.footer, { color: c.muted }]}>
        Já tem conta?{' '}
        <Text style={[styles.strong, { color: c.good }]} onPress={() => router.back()} accessibilityRole="link">
          Entrar
        </Text>
      </Text>
    </AuthCard>
  );
}

const styles = StyleSheet.create({
  terms: { fontFamily: fonts.sans, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  underline: { textDecorationLine: 'underline' },
  footer: { fontFamily: fonts.sans, fontSize: 15, textAlign: 'center' },
  strong: { fontFamily: fonts.extrabold },
});
