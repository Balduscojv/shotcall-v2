// Cópia de web/src/lib/types.ts (formatos das API Resources do Laravel). Ao mudar lá, copie para cá.
// Só no app: TokenResponse, no fim.

export type UserRole = "admin" | "moderator" | "player";

export type User = {
  id: number;
  name: string;
  handle: string | null;
  email?: string;
  /** Só vem para o próprio usuário e para admins. */
  email_verified?: boolean;
  /** Horário da confirmação do e-mail (null = não confirmado). Só vem para admins. */
  email_verified_at?: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  /** Só vem para o próprio usuário e para admins. */
  role?: UserRole;
  /** Prêmios em uso. Vem no /me, no perfil e nas listas de usuários. */
  equipped?: Equipped;
};

export type CosmeticSlot = "BANNER" | "FRAME" | "TITLE";

/** Resumo de um prêmio em uso, o suficiente para desenhar. */
/** Visual de um prêmio: arte do front (asset_key) ou, nos criados pela moderação, imagem/cor. */
export type CosmeticLook = { asset_key: string | null; rarity: Rarity; color?: string | null; image_url?: string | null };

export type EquippedItem = CosmeticLook & { key: string; name: string };

export type Equipped = { banner: EquippedItem | null; frame: EquippedItem | null; title: EquippedItem | null };

/** Prêmio do catálogo (app/Http/Resources/CosmeticResource.php). */
export type Cosmetic = {
  key: string;
  name: string;
  description: string | null;
  slot: CosmeticSlot;
  rarity: Rarity;
  source: string | null;
  /** Só para admin: o que libera o prêmio (SIGNUP, ...). Nulo = só pela moderação. */
  trigger?: string | null;
  asset_key: string | null;
  package_key: string | null;
  /** Visual dos prêmios criados pela moderação. */
  color?: string | null;
  image_url?: string | null;
  /** Só para admin: desativado não é mais liberado (quem tem continua usando). */
  active?: boolean;
  /** Recompensa de missão secreta. Só aparece assim depois de liberada (ou para admin). */
  secret?: boolean;
  /** Em coleções de um usuário: se ele tem e se está usando. */
  owned?: boolean;
  equipped?: boolean;
  unlocked_at: string | null;
  reason: string | null;
};

/** Missão secreta ainda não liberada: só tipo, raridade e a dica vaga (meta.locked de /me/cosmetics). */
export type LockedMission = { id: number; slot: CosmeticSlot; rarity: Rarity; hint: string | null };

/** Time da NBA com as cores da paleta (app/Http/Resources/GameResource.php). */
export type Team = {
  id: number;
  tricode: string;
  city: string;
  name: string;
  primary_color: string;
  secondary_color: string;
};

export type GameStatus = "SCHEDULED" | "LIVE" | "FINAL" | "POSTPONED";

/** Jogo no calendário. `clock` só vem com o jogo ao vivo. */
export type Game = {
  id: string;
  phase: "PRESEASON" | "REGULAR" | "PLAYIN" | "PLAYOFFS";
  start_time: string;
  status: GameStatus;
  period: number;
  clock: string | null;
  home_score: number;
  away_score: number;
  arena: string | null;
  national_tv: string | null;
  round: number | null;
  /** Só na lista do calendário: o resumo do meu palpite neste jogo. */
  my_shot_call?: { status: ShotCallStatus; correct: number | null; points: number | null } | null;
  home: Team;
  away: Team;
};

/** GET /games: o dia da NBA (horário de Nova York), a semana em volta e os vizinhos com jogo. */
export type GamesDay = {
  data: Game[];
  meta: {
    date: string;
    today: string;
    week: { date: string; games: number; live: number }[];
    prev_date: string | null;
    next_date: string | null;
  };
};

export type BoxLine = {
  player_id: number;
  name: string | null;
  position: string | null;
  jersey: string | null;
  minutes: string | null;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  fgm: number;
  fga: number;
  fg3m: number;
  ftm: number;
  fta: number;
  plus_minus: number;
};

export type Leader = { player_id: number; name: string | null; value: number } | null;

export type TeamSheet = {
  totals: Record<"pts" | "reb" | "ast" | "stl" | "blk" | "tov" | "fgm" | "fga" | "fg3m" | "ftm" | "fta", number>;
  leaders: { pts: Leader; reb: Leader; ast: Leader };
  players: BoxLine[];
};

/** Arremesso de quadra, com a posição em % da quadra (comprimento × largura). */
export type Shot = { n: number; period: number; clock: string; team_id: number; player_id: number | null; three: boolean; made: boolean; x: number; y: number };

export type ShotCallStatus = "OPEN" | "LOCKED" | "SETTLED" | "VOID";
export type MarginBand = "M1_5" | "M6_10" | "M11_15" | "M16_PLUS";
export type ShotCallMarket = "winner" | "margin" | "mvp";

/** Jogador que pode ser MVP do jogo, com a média de pontos fantasy na temporada. */
export type MvpCandidate = {
  id: number;
  name: string;
  team_id: number;
  position: string | null;
  jersey: string | null;
  average: number | null;
  games: number;
};

/** Meu shot call no jogo (GameController::shotCallBlock). */
export type GameShotCall = {
  locked: boolean;
  lock_at: string;
  mine: {
    status: ShotCallStatus;
    winner_team_id: number;
    margin_band: MarginBand;
    mvp: { id: number; name: string; team_id: number } | null;
    /** Ao vivo: "se acabasse agora" (provisional). Encerrado: o resultado apurado. */
    correct: number | null;
    points: number | null;
    markets: Record<ShotCallMarket, boolean> | null;
    provisional: boolean;
  } | null;
  candidates: MvpCandidate[];
  /** Faixa da diferença atual no placar. */
  margin: MarginBand | null;
  mvp_leader: { id: number; name: string; team_id: number; points: number } | null;
  accuracy: { rate: number | null; counted: number; tier: Tier | null };
};

export type GameDetail = Game & {
  periods: { period: number; home_points: number; away_points: number }[];
  teams: { home: TeamSheet; away: TeamSheet };
  shots: Shot[];
  shot_call: GameShotCall;
};

/** Relação de quem vê com o dono do perfil. */
export type Friendship = "SELF" | "FRIENDS" | "SENT" | "RECEIVED" | "NONE";

export type Tier = "SILVER" | "GOLD" | "DIAMOND" | "PERFECT";
export type AccuracyMode = "GAME" | "WEEK" | "SEASON" | "BRACKET";

export type Profile = User & {
  member_since: string | null;
  friendship: Friendship;
  counts: { shot_calls: number; awards: number; leagues: number; friends: number };
  accuracy: Partial<Record<AccuracyMode, { rate: number | null; counted: number; tier: Tier | null }>>;
  /** Vitrine: pódios de liga no fim de temporada, campeões primeiro. */
  trophies: LeagueTrophy[];
};

/** Troféu de liga (ProfileController::trophies). Nome e cor da liga como eram no fim da temporada. */
export type LeagueTrophy = {
  rank: number;
  competition: Competition;
  season: string;
  league_name: string;
  league_color: string;
  /** Nulo se a liga foi excluída ou se quem vê não pode abri-la. */
  league_slug: string | null;
  members_count: number;
  score: number;
};

type TeamScore = { tricode: string; color: string; score: number };

export type ShotCallHistory = {
  id: number;
  status: "OPEN" | "LOCKED" | "SETTLED" | "VOID";
  correct: number | null;
  points: number | null;
  settled_at: string | null;
  pick: { winner: string | null; margin_band: string; mvp: string | null };
  game: { id: string; start_time: string; status: string; home: TeamScore; away: TeamScore };
};

export type Paginated<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
};

export type Rarity = "COMMON" | "RARE" | "EPIC" | "LEGENDARY";

export type Competition = "FANTASY" | "SHOTCALL";
export type LeagueRole = "OWNER" | "ADMIN" | "MEMBER";
export type LeaguePrivacy = "PUBLIC" | "PRIVATE";

export type ProfileLeague = {
  slug: string;
  name: string;
  color: string;
  is_global: boolean;
  privacy: LeaguePrivacy;
  competitions: Competition[];
  members_count: number;
  /** Nulo = sem limite (Liga Global). */
  max_members: number | null;
  role: LeagueRole | null;
  rank: number | null;
  /** Temporada encerrada: ranking congelado, vira histórico. */
  finished: boolean;
};

/** Liga vista por mim (app/Http/Resources/LeagueResource.php). */
export type League = {
  slug: string;
  name: string;
  color: string;
  description: string | null;
  privacy: LeaguePrivacy;
  competitions: Competition[];
  is_global: boolean;
  members_count: number;
  /** Nulo = sem limite (Liga Global). */
  max_members: number | null;
  role: LeagueRole | null;
  /** Só para membros. */
  invite_code?: string;
  finished_at: string | null;
  can: { update: boolean; moderate: boolean; change_roles: boolean; delete: boolean; join: boolean; leave: boolean };
};

/** Liga pública na busca (GET /leagues/search). */
/** A global não aparece na busca nem tem convite: aqui sempre há limite. */
export type PublicLeague = Pick<League, "slug" | "name" | "color" | "description" | "competitions" | "members_count"> & {
  max_members: number;
  is_member: boolean;
};

/** Prévia do convite (GET /leagues/invite/{code}). */
export type LeagueInvite = Omit<PublicLeague, "is_member"> & { privacy: LeaguePrivacy; owner: User; is_member: boolean };

export type LeagueMember = User & { league_role: LeagueRole };

export type StandingsBoard = "fantasy" | "patrimony" | "shotcall";
export type StandingsPeriod = "round" | "month" | "season";

export type StandingRow = {
  rank: number;
  /** Posições que subiu (negativo: desceu) desde a rodada anterior. */
  move: number | null;
  /** Nulo no patrimônio de quem ainda não tem time. */
  score: number | null;
  is_me: boolean;
  user: User;
};

export type Standings = {
  data: StandingRow[];
  meta: {
    boards: StandingsBoard[];
    board: StandingsBoard;
    period: StandingsPeriod;
    round: {
      number: number;
      status: FantasyRound["status"];
      month: string;
      /** O período inclui a rodada em andamento: os pontos dela são parciais. */
      provisional: boolean;
      /** Tem jogo da rodada rolando agora. */
      live: boolean;
    } | null;
    rounds: number[];
    me: StandingRow | null;
    total: number;
  };
};

export type FriendRequests = { received: User[]; sent: User[] };

/** Resultado da busca por @ (GET /friends/search), com a relação comigo. */
export type FriendSearchResult = User & { friendship: Friendship };

/** Rodada do fantasy (FantasyController::roundInfo). */
export type FantasyRound = {
  id: number;
  number: number;
  status: "UPCOMING" | "OPEN" | "LOCKED" | "SETTLING" | "SETTLED";
  starts_at: string;
  ends_at: string;
  /** Quando o mercado fecha: alguns minutos antes do primeiro jogo da rodada. */
  lock_at: string | null;
  /** Mercado aberto antes da apuração da rodada anterior: os preços mudam quando ela for apurada. */
  provisional_prices: boolean;
};

/** Vaga na quadra: uma por posição detalhada. */
export type FantasySlot = PlayerRole;
export type FantasyPosition = "G" | "F" | "C";
/** Posição detalhada: PG armador, SG ala-armador, SF ala, PF ala-pivô, C pivô. */
export type PlayerRole = "PG" | "SG" | "SF" | "PF" | "C";

/** Jogador no mercado da rodada. */
export type MarketPlayer = {
  id: number;
  name: string;
  team_id: number;
  position: FantasyPosition;
  role: PlayerRole | null;
  jersey: string | null;
  price: number;
  variation: number;
  min_to_gain: number;
  average: number | null;
  games_played: number;
  games_in_round: number;
};

export type FantasyTeamPlayer = {
  slot: FantasySlot;
  id: number;
  name: string;
  position: FantasyPosition;
  role: PlayerRole | null;
  team: Team | null;
  price: number;
  bought_at_price: number;
  /** Pontos na rodada até agora (cestinha já multiplicado). */
  points: number;
  games_played: number;
  games_in_round: number;
  live: boolean;
  cestinha: boolean;
};

/** Boost dos palpites na rodada (app/Services/Fantasy/ShotCallBoost.php). */
export type ShotCallBoost = {
  /** Multiplicador aplicado: 0,04 = +4%. */
  value: number;
  /** Soma dos acertos antes do teto. */
  raw: number;
  cap: number;
  calls: number;
  hits: Record<ShotCallMarket, number>;
};

export type FantasyTeam = {
  cestinha_id: number | null;
  balance: number;
  patrimony: number;
  cost: number;
  /** Pontos dos 5 (cestinha em dobro), antes do boost. */
  base_points: number;
  /** Total da rodada: base × (1 + boost). */
  points: number;
  boost: ShotCallBoost;
  players: FantasyTeamPlayer[];
};

export type FantasyTeamResponse = {
  data: {
    round: FantasyRound;
    starting_balance: number;
    /** Orçamento para escalar sem time salvo (provisório se os preços forem). */
    patrimony: number;
    cestinha_multiplier: number;
    team: FantasyTeam | null;
    /** Rodada anterior ainda rolando enquanto o mercado desta já abriu: as parciais dela. */
    previous: { round: FantasyRound; team: FantasyTeam | null } | null;
  };
};

export type MarketResponse = { data: MarketPlayer[]; meta: { round: FantasyRound; teams: Team[] } };

/** Notificação do sininho (NotificationResource). */
export type AppNotification = {
  id: string;
  kind: "friend_request" | "friend_accepted" | "award" | "round_settled" | "lineup_over_budget" | (string & {});
  title: string;
  body: string;
  url: string | null;
  actor: { name: string; handle: string; avatar_url: string | null } | null;
  read_at: string | null;
  created_at: string;
};

/** Prêmio na moderação do catálogo (GET /admin/cosmetics). */
export type AdminCosmetic = Cosmetic & { active: boolean; owners_count: number; missions: { id: number; name: string }[] };

/**
 * Parâmetro de uma condição de missão. O valor é sempre inteiro; o tipo diz como escolher:
 * número livre, uma das opções, ou uma liga (0 = qualquer liga).
 */
export type ConditionParam = {
  name: string;
  label: string;
  help?: string;
  type?: "int" | "choice" | "league";
  options?: { value: number; label: string }[];
  min: number;
  max: number;
  default: number;
};

/** Liga para vincular a uma missão (GET /admin/missions/leagues). */
export type MissionLeague = { id: number; name: string; slug: string; color: string; members_count: number; finished: boolean };

/** Tipo de condição do catálogo (GET /admin/missions/conditions). */
export type MissionCondition = { key: string; label: string; description: string; params: ConditionParam[] };

/** Missão na moderação (MissionResource). */
export type Mission = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  condition: string;
  condition_label: string;
  params: Record<string, number>;
  /** Parâmetros legíveis para a lista: rótulo => valor (nome da liga, da opção). */
  params_display: Record<string, string>;
  secret: boolean;
  hint: string | null;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  rewards: (CosmeticLook & { key: string; name: string; slot: CosmeticSlot; active: boolean })[];
};

/** Linha do box score de um jogo do jogador. */
export type PlayerGameLine = {
  minutes: string | null;
  pts: number; reb: number; ast: number; stl: number; blk: number; tov: number;
  fgm: number; fga: number; fg3m: number; ftm: number; fta: number;
  plus_minus: number;
};

/** Página do jogador (PlayerController@show). */
export type PlayerDetail = {
  id: number;
  name: string;
  position: FantasyPosition | null;
  role: PlayerRole | null;
  jersey: string | null;
  active: boolean;
  team: Team | null;
  round: { id: number; number: number; status: FantasyRound["status"] } | null;
  price: number | null;
  variation: number | null;
  min_to_gain: number | null;
  games_in_round: number;
  season: { games: number; average: number | null; best: number | null; total: number };
  price_history: { round: number; price: number; variation: number }[];
  games: {
    id: string;
    start_time: string;
    home: boolean;
    opponent: Team;
    team_score: number;
    opponent_score: number;
    status: string;
    points: number;
    breakdown: Record<string, number>;
    line: PlayerGameLine | null;
  }[];
  upcoming: { id: string; start_time: string; home: boolean; opponent: Team }[];
};

/** Resposta de POST /api/auth/token. */
export type TokenResponse = { data: User; token: string };

/** Missão na moderação (MissionResource). Criar e editar continua no site. */
export type AdminMission = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  condition: string;
  condition_label: string;
  /** Parâmetros legíveis: rótulo => valor (nome da liga, da opção). */
  params_display: Record<string, string>;
  secret: boolean;
  hint: string | null;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  rewards: (CosmeticLook & { key: string; name: string; slot: CosmeticSlot; active: boolean })[];
};

/** Rodada na moderação do mercado (GET /admin/fantasy/rounds). */
export type AdminRound = {
  id: number;
  number: number;
  status: 'UPCOMING' | 'OPEN' | 'LOCKED' | 'SETTLING' | 'SETTLED';
  starts_at: string;
  ends_at: string;
  lock_at: string | null;
  prices: number;
  teams: number;
  previous_status: string | null;
  can_open: boolean;
  can_close: boolean;
};
