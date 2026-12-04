// Cliente da API Laravel no app. Diferente do web: não há proxy do Next nem cookie de sessão.
// Toda chamada vai direto para EXPO_PUBLIC_API_URL com o token Sanctum em "Authorization: Bearer".

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: FieldErrors = {},
  ) {
    super(message);
  }

  /** Primeira mensagem do campo, para mostrar abaixo do input. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
/** Endereço do site, para links que a pessoa compartilha (convite de liga) e páginas abertas no navegador. */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/+$/, '');

/** Primeira mensagem de erro útil de uma chamada (campo pedido, depois liga/código, depois a geral). */
export function errorText(e: unknown, ...fields: string[]): string {
  if (!(e instanceof ApiError)) return 'Não deu certo.';
  for (const f of [...fields, 'league', 'code']) {
    const m = e.field(f);
    if (m) return m;
  }
  return e.message;
}

/** Foto e banner podem vir relativos ("/storage/..."), que no web o Next resolve. Aqui viram URL completa. */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

// O token fica em memória para não ler o SecureStore a cada chamada; a sessão (session.tsx) o mantém.
let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setApiToken(value: string | null): void {
  token = value;
}

/** A sessão registra o que fazer quando a API responde 401 (token revogado ou expirado). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// No plano grátis do Render a API dorme sem uso e leva 1–3 min para acordar. Enquanto isso o
// Render responde 502/503/504 sem a requisição chegar ao Laravel, então repetir é seguro.
const WAKING_STATUS = new Set([502, 503, 504]);
const WAKING_DELAYS_MS = [2_000, 4_000, 6_000, 8_000, 10_000, ...Array<number>(12).fill(15_000)];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWaking(input: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= WAKING_DELAYS_MS.length;
    try {
      const res = await fetch(input, init);
      if (last || !WAKING_STATUS.has(res.status)) return res;
    } catch (e) {
      if (last) throw e;
    }
    await sleep(WAKING_DELAYS_MS[attempt]);
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!API_URL) {
    throw new ApiError(0, 'O app está sem EXPO_PUBLIC_API_URL. Veja mobile/.env.example.');
  }

  const method = init.method ?? (init.body === undefined ? 'GET' : 'POST');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  // FormData (upload de imagem) segue como multipart; o resto vai em JSON.
  const isForm = init.body instanceof FormData;
  if (init.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetchWaking(`${API_URL}/api${path}`, {
      method,
      headers,
      body: init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Tente de novo.');
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Token que deixou de valer (saiu em outro lugar, trocou a senha): a sessão volta para o login.
    if (res.status === 401 && token) onUnauthorized?.();

    const message =
      res.status === 413
        ? 'O arquivo é grande demais para enviar.'
        : res.status === 429
          ? 'Muitas tentativas. Espere um minuto e tente de novo.'
          : res.status >= 500 || !data
            ? 'O servidor não respondeu direito. Tente de novo.'
            : (data.message ?? 'Algo deu errado.');
    throw new ApiError(res.status, message, data?.errors ?? {});
  }
  return data as T;
}
