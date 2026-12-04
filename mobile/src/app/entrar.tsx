import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { AuthAlert, AuthCard } from '@/components/auth-card';
import { BrandButton } from '@/components/brand-button';
import { Field } from '@/components/field';
import { API_URL, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { fonts, usePalette } from '@/theme';

/** Entrar (web: app/(auth)/entrar + LoginForm). Login por token; o app fica conectado até sair. */
export default function SignInScreen() {
  const c = usePalette();
  const { signIn } = useSession();
  const email = useRef('');
  const password = useRef('');
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  // A API pode estar dormindo (Render Free): acorda enquanto a pessoa digita.
  useEffect(() => {
    if (API_URL) void fetch(`${API_URL}/up`).catch(() => undefined);
  }, []);

  async function submit() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await signIn(email.current.trim(), password.current);
      // Daqui o Stack.Protected do _layout leva para as abas.
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Algo deu errado.'));
      setPending(false);
    }
  }

  const fieldErrors = error && Object.keys(error.errors).length > 0;

  return (
    <AuthCard title="ENTRAR" lead="Volta pra quadra. Seus palpites estão esperando.">
      {error && !fieldErrors ? <AuthAlert>{error.message}</AuthAlert> : null}

      <Field
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        returnKeyType="next"
        editable={!pending}
        onChangeText={(t) => (email.current = t)}
        error={error?.field('email')}
      />
      <Field
        label="Senha"
        secureTextEntry
        autoComplete="current-password"
        autoCapitalize="none"
        returnKeyType="go"
        editable={!pending}
        onChangeText={(t) => (password.current = t)}
        onSubmitEditing={() => void submit()}
        error={error?.field('password')}
      />

      <Pressable onPress={() => router.push('/esqueci-senha')} accessibilityRole="link" style={styles.forgot}>
        <Text style={[styles.link, { color: c.link }]}>Esqueci a senha</Text>
      </Pressable>

      <BrandButton label={pending ? 'Entrando…' : 'Entrar'} onPress={() => void submit()} loading={pending} />

      <Text style={[styles.footer, { color: c.muted }]}>
        Ainda não tem conta?{' '}
        <Text style={[styles.signup, { color: c.good }]} onPress={() => router.push('/criar-conta')} accessibilityRole="link">
          Criar conta grátis
        </Text>
      </Text>
    </AuthCard>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', marginTop: -8, minHeight: 44, justifyContent: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 15 },
  footer: { fontFamily: fonts.sans, fontSize: 15, textAlign: 'center' },
  signup: { fontFamily: fonts.extrabold },
});
