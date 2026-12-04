# ClutchCall: migração web → app nativo (Expo)

Lista de trabalho da skill `expo-web-to-native` (`.claude/skills/expo-web-to-native`). Cada rodada pega o
primeiro item sem marcação em **nativize-now**, refaz a tela em nativo, verifica rodando e marca aqui.

Avaliação feita em 2026-12-03 a partir de `web/` (Next.js 16, React 19, `cacheComponents`).

## Arquitetura

```
shotcall-v2/
├── backend/   Laravel: API única dos dois apps (não muda de lugar)
├── web/       Next.js: continua sendo o site completo, inclusive o admin
└── mobile/    Expo (novo): cliente da mesma API, sem passar pelo Next
```

- **Backend fica onde está.** O app vira mais um cliente HTTP do Laravel. Nada de EAS Hosting: as regras
  (palpite, fantasy, ligas, prêmios, apuração) continuam só no Laravel.
- **O web não é convertido.** Ele continua igual. As únicas mudanças nele são separar "busca de dados" de
  "desenho" nos componentes que o mobile for reaproveitar.

## O que muda (achados da avaliação)

| Assunto | Hoje no web | No app | Impacto |
|---|---|---|---|
| Sessão | Cookie `clutchcall_session` via proxy do Next + CSRF | Token Bearer do Sanctum guardado no `expo-secure-store` | Backend precisa de uma rota de login que devolva token (e logout que o revogue). `User` já tem `HasApiTokens`, a tabela `personal_access_tokens` existe e as rotas usam `auth:sanctum`, que já aceita Bearer. |
| Busca de dados | Toda página tem um componente `async` interno que chama `serverApi()` (lê cookies no servidor do Next) | Componente cliente que busca na API com URL absoluta (`EXPO_PUBLIC_API_URL`) | Cada tela precisa ser separada em "busca" + "desenho" antes de ir pro app, até no shell DOM. |
| API acordando | `fetchWaking`: o Render Free dorme e leva 1–3 min para acordar | Mesmo problema, com o app parado numa tela de carregamento | Num app isso é bem pior que no site (e arrisca reprovação na revisão da Apple). Avaliar plano pago no Render antes de publicar. |
| Login com Google | Link do navegador → `/api/auth/google/callback` → volta logado com cookie | `expo-auth-session` + deep link (`clutchcall://`) devolvendo token | Backend precisa de um callback que entregue token ao app. |
| **Sign in with Apple** | não existe | Obrigatório na App Store quando o app oferece login com Google (diretriz 4.8) | Decidir: implementar Apple no iOS, ou tirar o Google do app iOS. |
| Navegação | `next/link` e `next/navigation` em ~30 componentes (inclusive os só de desenho: `GameCard`, `LeagueCard`, `Standings`, `WeekStrip`, `TeamLive`) | `expo-router` | Para reaproveitar componentes em DOM, o `Link` precisa vir de fora (prop ou adaptador). |
| Estilo | Tailwind v4 + `globals.css` (fontes Anton, Bungee, Manrope e Permanent Marker via `next/font/google`) | DOM: importar o CSS do web. Nativo: `StyleSheet`/NativeWind + `expo-font` | Os tokens do tema (direção E, tema claro, ver memória do rebrand) precisam virar constantes compartilhadas. |
| Tema claro/escuro | `ThemeScope`/`ThemeToggle` no layout (script no navegador) | `useColorScheme()` + preferência salva | O layout do app é sempre nativo. |
| Atualização ao vivo | `AutoRefresh` (`router.refresh` a cada N s), `LockCountdown` | Refetch por intervalo/foco (`expo-data-fetching`) | Sem mudança no backend. |
| Notificações | Sino com polling | Polling no começo; push (`expo-notifications`) depois | Push exige backend (tokens de aparelho) e é um item à parte. |
| Upload de foto | `<input type=file>` + FormData | `expo-image-picker` + FormData | Rota `POST /api/me/avatar` já serve. |
| Gráfico de arremessos | `ShotChart` em SVG (cliente) | `react-native-svg`, ou manter em DOM | Candidato a híbrido. |
| Links de e-mail | Convite de liga, redefinir senha, verificar e-mail abrem URLs do site | Universal links / esquema `clutchcall://` | Sem isso, os links continuam abrindo no site (aceitável no começo). |
| Pagamentos | nenhum | — | Nada de compra no app, então sem IAP/RevenueCat por enquanto. Se prêmios/cosméticos virarem pagos, tem que ser compra na loja. |

## Pré-requisitos (antes da primeira tela)

- [x] Backend: `POST /api/auth/token` (e-mail + senha → token Sanctum com nome do aparelho), `DELETE /api/auth/token` (revoga), com testes. O login do web não muda.
- [x] Backend: cadastro devolvendo token: `POST /api/auth/token/register` (a criação da conta fica em `AccountRegistration`, igual para web e app).
- [x] Backend: `DELETE /api/me` funciona só com token (exclusão de conta dentro do app, exigida pela App Store). O app sai por `DELETE /api/auth/token`.
- [x] Scaffold `mobile/` com `create-expo-app` (SDK 56+, Expo Router), rotas espelhando o web, cliente `api()` com Bearer + `EXPO_PUBLIC_API_URL`.
- [x] ~~Shell DOM~~: pulado. Todas as telas foram direto para nativo.
- [x] Tokens de tema e fontes compartilhados entre web e mobile.

## Abas do app

Mesmo menu do web: **Jogos** · **Time** · **Ligas** · **Perfil**, e **Adm** só para admin (o link "Admin"
do web, com Usuários, Prêmios, Missões e Mercado; criar e editar prêmio ou missão abre o site).
A barra é própria (`components/tab-bar.tsx`), não a nativa: placa com contorno grosso e sombra chapada, aba
ativa em pílula na cor da marca. Todo topo é a faixa de alambrado (`components/app-header.tsx`) com a marca e o
sino; no Perfil, também a engrenagem. As telas ficam sobre o concreto (`components/backdrop.tsx`).
Sair fica em Configurações.

## nativize-now (por valor, de cima para baixo)

- [x] Entrar — `/entrar` (`LoginForm`, `GoogleButton`). Formulário nativo; login por token. Google entra só depois da decisão sobre Apple.
- [x] Criar conta — `/criar-conta` (`RegisterForm`).
- [x] Time — `/time` (`TeamBuilder` 360 linhas, `TeamLive`, `LockCountdown`, `AutoRefresh`). Tela principal do fantasy: lista de mercado com filtros, escalação 2 armadores / 2 alas / 1 pivô + cestinha, orçamento. Lista nativa + sheet de jogador.
- [x] Jogos — `/jogos` (`WeekStrip`, `GameCard`, `AutoRefresh`). Carrossel de dias + lista de jogos.
- [x] Jogo — `/jogos/[id]` (`TeamDuel`, `LeadersPanel`, `ShotCallPanel`/`ShotCallForm`, `ShotChart`, `LiveBadge`). **Híbrido**: tela nativa, `ShotChart` pode ficar em DOM.
- [x] Ligas — `/ligas` (`LeagueCard`, `LeagueForms` → entrar por código).
- [x] Liga — `/ligas/[slug]` (`Standings` 232 linhas, `LeagueCrest`, `Avatar`).
- [x] Perfil — `/perfil` e `/u/[handle]` (`ProfileHeader`, `TabStates`, molduras/banners de `cosmetics`).
- [x] Notificações — `/notificacoes` (`MarkAllRead`, `Avatar`).

## nativize-later (ficam em DOM até lá)

- [x] Jogador — `/jogadores/[id]` (`PlayerPhoto`, `TeamLogo`)
- [x] Amigos — `/u/[handle]/amigos` (`FriendForms` 266 linhas)
- [x] Ligas do usuário — `/u/[handle]/ligas`
- [x] Prêmios — `/u/[handle]/premios` (`CosmeticCard`, `LockedMissionCard`, `EquipButton`)
- [x] Nova liga — `/ligas/nova` (`LeagueForms`)
- [x] Editar liga — `/ligas/[slug]/editar` (`LeagueForms`)
- [x] Convite de liga — `/ligas/convite/[code]` (`JoinInviteButton`). Ganha valor quando houver deep link.
- [x] Configurações — `/configuracoes` (`AccountForms` 203 linhas; upload de foto → `expo-image-picker`)
- [x] Esqueci a senha — `/esqueci-senha` (`PasswordResetForms`)
- [ ] Redefinir senha — `/redefinir-senha` (depende de deep link; até lá abre no site)
- [x] Verificar e-mail — `/verificar-email` (`ResendVerification`)

## port-as-is (DOM ou navegador)

- [x] Termos — `/termos`: abrir no navegador do app (`expo-web-browser`)
- [x] Privacidade — `/privacidade`: idem

## Só no web (não entram no app)

- Landing `/` (no app vira a tela de boas-vindas/entrar)
- Admin inteiro: `/admin/mercado`, `/admin/missoes` (+ nova, `[id]`), `/admin/premios` (+ novo, `[key]`), `/admin/usuarios` (+ `[handle]/premios`)
- `acordar/route.ts`, `proxy.ts`, `lib/server-api.ts`, `lib/redis.ts` (Upstash): servidor do Next

## Decisões em aberto

1. **Apple:** implementar Sign in with Apple ou deixar o app iOS só com e-mail e senha?
2. **Hospedagem da API:** continuar no Render Free (API dorme) ou subir de plano antes de publicar o app?
3. **Push:** entra no primeiro lançamento ou depois?
4. **Verificação:** no Windows não tem simulador iOS. A parte da skill com `simctl`/`argent` no iOS não roda aqui; testar no iPhone pelo Expo Go (com túnel para o Laravel local) e/ou num emulador Android.

## Registro

<!-- Uma linha por item resolvido: "<tela> — done" ou "<tela> — blocked: <motivo> — needs <o que destrava>" -->
- Login por token no backend — done (2026-12-03). Trocar a senha revoga os tokens dos outros aparelhos; redefinir pelo e-mail revoga todos.
- Todas as telas do web (fora admin e landing) em nativo — done (2026-12-03). Jogos, Jogo, Time, Ligas, Liga (ranking, convite, membros), nova/editar/convite de liga, perfil próprio e de outros com abas Palpites/Prêmios/Ligas/Amigos, Notificações, Configurações (tema, conta, senha, excluir, reenviar confirmação), Jogador, Entrar, Criar conta, Esqueci a senha. Termos e Privacidade abrem no navegador do app. Verificar e-mail: aviso + reenvio em Configurações; o link do e-mail abre no site.
- Redefinir senha — blocked: o link do e-mail abre no site — needs universal links / esquema clutchcall://.
