import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ApiError, setApiToken, setUnauthorizedHandler } from '@/lib/api';
import type { TokenResponse, User } from '@/lib/types';

const TOKEN_KEY = 'clutchcall.token';
// O usuário fica guardado para o app abrir logado mesmo com a API dormindo ou sem internet.
const USER_KEY = 'clutchcall.user';

type Session =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'signedIn'; user: User };

type SessionContextValue = Session & {
  signIn: (email: string, password: string) => Promise<void>;
  /** Cria a conta pelo app (já entra, com token). */
  signUp: (fields: { name: string; handle: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Troca o usuário guardado depois de buscar o /me de novo (ex.: editou o perfil). */
  setUser: (user: User) => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

async function clearStored(): Promise<void> {
  setApiToken(null);
  await Promise.all([SecureStore.deleteItemAsync(TOKEN_KEY), SecureStore.deleteItemAsync(USER_KEY)]);
}

/** Nome do token na lista de aparelhos da conta. */
const deviceName = () => Device.deviceName ?? Device.modelName ?? 'App ClutchCall';

async function storeUser(user: User): Promise<void> {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading', user: null });

  const dropSession = useCallback(() => {
    void clearStored();
    setSession({ status: 'signedOut', user: null });
  }, []);

  // Abertura do app: token guardado → confere no /me. Sem token → login.
  useEffect(() => {
    setUnauthorizedHandler(dropSession);
    let cancelled = false;

    (async () => {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        if (!cancelled) setSession({ status: 'signedOut', user: null });
        return;
      }
      setApiToken(token);
      const cached = await SecureStore.getItemAsync(USER_KEY);

      try {
        const { data } = await api<{ data: User }>('/me');
        await storeUser(data);
        if (!cancelled) setSession({ status: 'signedIn', user: data });
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          // O handler de 401 já limpou a sessão.
          return;
        }
        // Sem rede ou API fora do ar: segue com o usuário guardado, se houver.
        if (cached) setSession({ status: 'signedIn', user: JSON.parse(cached) as User });
        else dropSession();
      }
    })();

    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, [dropSession]);

  const startSession = useCallback(async ({ data, token }: TokenResponse) => {
    setApiToken(token);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await storeUser(data);
    setSession({ status: 'signedIn', user: data });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await api<TokenResponse>('/auth/token', { body: { email, password, device_name: deviceName() } });
      await startSession(res);
    },
    [startSession],
  );

  const signUp = useCallback(
    async (fields: { name: string; handle: string; email: string; password: string }) => {
      const res = await api<TokenResponse>('/auth/token/register', { body: { ...fields, device_name: deviceName() } });
      await startSession(res);
    },
    [startSession],
  );

  const signOut = useCallback(async () => {
    // Revoga o token no servidor; se a API não responder, sai do aparelho do mesmo jeito.
    await api('/auth/token', { method: 'DELETE' }).catch(() => undefined);
    await clearStored();
    setSession({ status: 'signedOut', user: null });
  }, []);

  const setUser = useCallback((user: User) => {
    void storeUser(user);
    setSession({ status: 'signedIn', user });
  }, []);

  const value = useMemo(() => ({ ...session, signIn, signUp, signOut, setUser }), [session, signIn, signUp, signOut, setUser]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession fora do SessionProvider');
  return ctx;
}
