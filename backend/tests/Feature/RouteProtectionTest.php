<?php

use App\Models\Cosmetic;
use App\Models\League;
use App\Models\Mission;
use App\Models\Round;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Routing\Route as RouteDefinition;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

/**
 * Rede de segurança: percorre TODAS as rotas da API. Uma rota nova que esquecer o
 * auth:sanctum ou o role:admin quebra este teste, em vez de ir para o ar aberta.
 */

/** As únicas rotas que respondem sem login. Mudou aqui? Tem que ser de propósito. */
const PUBLIC_API_ROUTES = [
    'POST api/auth/register',
    'POST api/auth/login',
    'POST api/auth/token',
    'POST api/auth/token/register',
    'POST api/auth/forgot-password',
    'POST api/auth/reset-password',
    'GET api/auth/providers',
    'GET api/auth/google/redirect',
    'GET api/auth/google/callback',
    'GET api/auth/verify-email/{id}/{hash}',
];

/** @return list<array{0: string, 1: string, 2: RouteDefinition}> método, uri, rota */
function apiRoutes(): array
{
    return collect(Route::getRoutes()->getRoutes())
        ->filter(fn (RouteDefinition $r) => str_starts_with($r->uri(), 'api/'))
        ->flatMap(fn (RouteDefinition $r) => collect($r->methods())->reject(fn ($m) => $m === 'HEAD')->map(fn ($m) => [$m, $r->uri(), $r]))
        ->values()->all();
}

/** Troca cada {parâmetro} por um valor que existe no banco, para a rota chegar até a checagem de papel. */
function fillRouteParams(string $uri): string
{
    $values = [
        '{user}' => 'ana',
        '{cosmetic}' => test()->cosmetic->key,
        '{mission}' => (string) Mission::query()->value('id'),
        '{round}' => (string) Round::query()->value('id'),
        '{league}' => test()->league->slug,
        '{game}' => '401000001',
        '{player}' => '1',
        '{slot}' => 'title',
        '{kind}' => 'avatar',
        '{code}' => test()->league->invite_code,
        '{id}' => (string) Str::uuid(),
        '{hash}' => 'x',
    ];

    return '/'.strtr($uri, $values);
}

beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
    $this->withHeader('Origin', 'http://localhost:3000');
    $this->ana = User::factory()->create(['handle' => 'ana']);
    // A rota de remover prêmio tem binding com escopo: o prêmio precisa ser da Ana para chegar ao role:admin.
    $this->cosmetic = Cosmetic::query()->orderBy('id')->first();
    $this->ana->cosmetics()->attach($this->cosmetic->id, ['unlocked_at' => now(), 'unlock_reason' => 'qa']);
    $this->league = League::create([
        'slug' => 'liga-qa', 'name' => 'Liga QA', 'color' => '#ff6b00', 'owner_id' => $this->ana->id,
        'invite_code' => 'QA1234', 'competitions' => ['FANTASY'],
    ]);
});

it('toda rota da API fora da lista pública exige login (401)', function () {
    $open = [];
    foreach (apiRoutes() as [$method, $uri]) {
        if (in_array("{$method} {$uri}", PUBLIC_API_ROUTES, true)) {
            continue;
        }
        $status = $this->json($method, fillRouteParams($uri))->status();
        if ($status !== 401) {
            $open[] = "{$method} {$uri} → {$status}";
        }
    }

    expect($open)->toBe([]);
});

it('a lista de rotas públicas não tem rota que não existe mais', function () {
    $existing = collect(apiRoutes())->map(fn ($r) => "{$r[0]} {$r[1]}")->all();

    expect(array_diff(PUBLIC_API_ROUTES, $existing))->toBe([]);
});

it('toda rota de /api/admin exige o middleware role:admin', function () {
    $missing = collect(apiRoutes())
        ->filter(fn ($r) => str_starts_with($r[1], 'api/admin/'))
        ->reject(fn ($r) => in_array('role:admin', $r[2]->gatherMiddleware(), true))
        ->map(fn ($r) => "{$r[0]} {$r[1]}")->values()->all();

    expect($missing)->toBe([]);
});

it('jogador e moderador recebem 403 em toda rota de /api/admin', function (string $role) {
    $factory = User::factory();
    $user = ($role === 'moderator' ? $factory->moderator() : $factory)->create(['handle' => "{$role}_qa"]);

    $leaks = [];
    foreach (apiRoutes() as [$method, $uri]) {
        if (! str_starts_with($uri, 'api/admin/')) {
            continue;
        }
        $status = $this->actingAs($user)->json($method, fillRouteParams($uri))->status();
        if ($status !== 403) {
            $leaks[] = "{$method} {$uri} → {$status}";
        }
    }

    expect($leaks)->toBe([]);
})->with(['player', 'moderator']);

it('a conta com e-mail não confirmado entra e joga (nenhuma rota exige e-mail confirmado)', function () {
    $verifiedOnly = collect(apiRoutes())
        ->filter(fn ($r) => in_array('verified', $r[2]->gatherMiddleware(), true))
        ->map(fn ($r) => "{$r[0]} {$r[1]}")->values()->all();

    expect($verifiedOnly)->toBe([]);

    $unverified = User::factory()->unverified()->create(['handle' => 'sem_email']);
    $this->actingAs($unverified)->getJson('/api/me')->assertOk()->assertJsonPath('data.email_verified', false);
});
