import * as WebBrowser from 'expo-web-browser';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from '@/components/brand-button';
import { TextField } from '@/components/text-field';
import { ThemeToggle } from '@/components/theme-toggle';
import { GhostButton } from '@/components/ui';
import { api, ApiError, WEB_URL } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { User } from '@/lib/types';
import { fonts, usePalette } from '@/theme';

/** Configurações (web: /configuracoes): aparência, conta, senha, sair e excluir conta. */
export default function SettingsScreen() {
  const c = usePalette();
  const { user, signOut } = useSession();
  const [leaving, setLeaving] = useState(false);
  if (!user) return null;

  const confirmSignOut = () =>
    Alert.alert('Sair do ClutchCall?', 'Você vai precisar entrar de novo neste aparelho.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          void signOut();
        },
      },
    ]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <Section title="APARÊNCIA">
        <Text style={[styles.hint, { color: c.muted }]}>Escuro, claro ou Auto (segue o celular).</Text>
        <ThemeToggle />
      </Section>
      <Section title="CONTA">
        {user.email_verified === false ? <VerifyEmail /> : null}
        <AccountForm user={user} />
      </Section>
      <Section title="SENHA">
        <PasswordForm />
      </Section>

      <BrandButton label="Sair" variant="secondary" onPress={confirmSignOut} loading={leaving} />
      {user.email ? <Text style={[styles.hint, { color: c.subtle, textAlign: 'center' }]}>Conectado como {user.email}</Text> : null}

      {WEB_URL ? (
        <View style={styles.links}>
          <Pressable onPress={() => void WebBrowser.openBrowserAsync(`${WEB_URL}/termos`)} hitSlop={8}>
            <Text style={[styles.link, { color: c.link }]}>Termos de uso</Text>
          </Pressable>
          <Pressable onPress={() => void WebBrowser.openBrowserAsync(`${WEB_URL}/privacidade`)} hitSlop={8}>
            <Text style={[styles.link, { color: c.link }]}>Privacidade</Text>
          </Pressable>
        </View>
      ) : null}

      <Section title="EXCLUIR CONTA" danger>
        <DeleteAccount />
      </Section>
    </ScrollView>
  );
}

function Section({ title, danger, children }: { title: string; danger?: boolean; children: ReactNode }) {
  const c = usePalette();
  return (
    <View style={[styles.section, { backgroundColor: c.panel, borderColor: danger ? c.danger : c.surface }]}>
      <Text style={[styles.h2, { color: danger ? c.danger : c.fg }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Estado comum: enviando, erro da API e aviso de sucesso (useSubmit do web). */
function useSubmit() {
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    setDone(false);
    try {
      await action();
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Algo deu errado.'));
    } finally {
      setPending(false);
    }
  }
  const generic = error && Object.keys(error.errors).length === 0 ? error.message : null;
  return { error, pending, done, run, generic };
}

function Feedback({ generic, done, doneText }: { generic: string | null; done: boolean; doneText: string }) {
  const c = usePalette();
  if (generic) return <Text style={[styles.status, { color: c.danger }]}>{generic}</Text>;
  if (done) return <Text style={[styles.status, { color: c.good }]}>{doneText}</Text>;
  return null;
}

function AccountForm({ user }: { user: User }) {
  const { setUser } = useSession();
  const [name, setName] = useState(user.name);
  const [handle, setHandle] = useState(user.handle ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const { error, pending, done, run, generic } = useSubmit();

  const save = () =>
    run(async () => {
      await api('/me', { method: 'PATCH', body: { name, handle, email } });
      const { data } = await api<{ data: User }>('/me');
      setUser(data);
    });

  return (
    <View style={styles.form}>
      <TextField label="Nome" value={name} onChangeText={setName} autoComplete="name" maxLength={60} error={error?.field('name')} />
      <TextField
        label="Seu @"
        value={handle}
        onChangeText={setHandle}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        maxLength={24}
        hint="Trocar o @ muda o endereço do seu perfil."
        error={error?.field('handle')}
      />
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={error?.field('email')}
      />
      <Feedback generic={generic} done={done} doneText="Dados salvos." />
      <BrandButton label="Salvar" size="md" onPress={save} loading={pending} />
    </View>
  );
}

/** E-mail ainda não confirmado: reenviar o link de confirmação. */
function VerifyEmail() {
  const c = usePalette();
  const { error, pending, done, run, generic } = useSubmit();
  return (
    <View style={[styles.verify, { borderColor: c.ink, backgroundColor: c.surface }]}>
      <Text style={[styles.hint, { color: c.fg }]}>Seu e-mail ainda não foi confirmado. Procure o link na caixa de entrada (e no spam).</Text>
      <Feedback generic={generic ?? error?.message ?? null} done={done} doneText="Link enviado de novo." />
      <GhostButton label={pending ? 'Enviando…' : 'Mandar o link de novo'} disabled={pending} onPress={() => void run(() => api('/me/verification-email', { method: 'POST' }))} />
    </View>
  );
}

const googleHint ='Entrou com o Google e nunca criou senha? Crie uma pelo “Esqueci a senha” na tela de entrar.';

function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { error, pending, done, run, generic } = useSubmit();

  const save = () =>
    run(async () => {
      await api('/me/password', {
        method: 'PUT',
        body: { current_password: current, password, password_confirmation: confirm },
      });
      setCurrent('');
      setPassword('');
      setConfirm('');
    });

  return (
    <View style={styles.form}>
      <TextField
        label="Senha atual"
        value={current}
        onChangeText={setCurrent}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        hint={googleHint}
        error={error?.field('current_password')}
      />
      <TextField
        label="Nova senha"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        hint="Pelo menos 8 caracteres."
        error={error?.field('password')}
      />
      <TextField label="Repita a nova senha" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      <Feedback generic={generic} done={done} doneText="Senha trocada. As outras sessões foram encerradas." />
      <BrandButton label="Trocar senha" size="md" onPress={save} loading={pending} disabled={!current || !password} />
    </View>
  );
}

function DeleteAccount() {
  const c = usePalette();
  const { signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { error, pending, run, generic } = useSubmit();

  const remove = () =>
    Alert.alert('Excluir sua conta para sempre?', 'Palpites, times, prêmios, amizades e fotos somem. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await api('/me', { method: 'DELETE', body: { password } });
            await signOut();
          }),
      },
    ]);

  return (
    <View style={styles.form}>
      <Text style={[styles.hint, { color: c.muted }]}>
        Apaga sua conta e tudo o que é seu: palpites, times, prêmios, amizades e fotos. Você sai dos rankings. As ligas que você criou passam para
        outro membro, e a liga que ficar sem ninguém é excluída. <Text style={{ color: c.fg, fontFamily: fonts.bold }}>Não dá para desfazer.</Text>
      </Text>
      {!open ? (
        <GhostButton label="Quero excluir minha conta" onPress={() => setOpen(true)} />
      ) : (
        <>
          <TextField
            label="Confirme com sua senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            autoFocus
            hint={googleHint}
            error={error?.field('password') ?? error?.field('account')}
          />
          {generic ? <Text style={[styles.status, { color: c.danger }]}>{generic}</Text> : null}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <BrandButton label="Excluir para sempre" variant="danger" size="md" onPress={remove} loading={pending} disabled={!password} />
            </View>
            <GhostButton label="Cancelar" onPress={() => setOpen(false)} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48, gap: 20 },
  section: { borderWidth: 2, borderRadius: 24, padding: 18, gap: 14 },
  h2: { fontFamily: fonts.display, fontSize: 18 },
  hint: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20 },
  form: { gap: 14 },
  verify: { borderWidth: 2, borderRadius: 16, padding: 14, gap: 10 },
  status: { fontFamily: fonts.bold, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  link: { fontFamily: fonts.bold, fontSize: 14 },
});
