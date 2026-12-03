<?php

use App\Models\Cosmetic;
use App\Models\League;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

/**
 * Acesso cruzado: um usuário logado tentando ler ou mexer no que é de outro
 * (notificação, liga privada, perfil, prêmio, amizade). Tudo tem que barrar sem 500.
 */
TestResponse::macro('assertStatusIn', function (array $codes) {
    expect($codes)->toContain($this->status());

    return $this;
});
TestResponse::macro('assertStatusBelow500', function () {
    expect($this->status())->toBeLessThan(500, (string) $this->getContent());

    return $this;
});

beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
    $this->withHeader('Origin', 'http://localhost:3000');
    $this->ana = User::factory()->create(['handle' => 'ana']);
    $this->bia = User::factory()->create(['handle' => 'bia']);
    $this->caio = User::factory()->create(['handle' => 'caio']);

    // Liga privada da Ana com a Bia como membro comum. O Caio é de fora.
    $this->private = League::create([
        'slug' => 'privada', 'name' => 'Privada', 'color' => '#ff6b00', 'owner_id' => $this->ana->id,
        'invite_code' => 'PRIV01', 'competitions' => ['FANTASY'], 'privacy' => 'PRIVATE',
    ]);
    $this->private->members()->attach([$this->ana->id, $this->bia->id]);
});

it('não marca como lida a notificação de outra pessoa', function () {
    $id = (string) Str::uuid();
    DB::table('notifications')->insert([
        'id' => $id, 'type' => 'qa', 'notifiable_type' => $this->ana->getMorphClass(), 'notifiable_id' => $this->ana->id,
        'data' => '{}', 'read_at' => null, 'created_at' => now(), 'updated_at' => now(),
    ]);

    $this->actingAs($this->caio)->postJson("/api/notifications/{$id}/read")->assertNotFound();
    $this->actingAs($this->caio)->postJson('/api/notifications/read')->assertSuccessful();

    expect(DB::table('notifications')->where('id', $id)->value('read_at'))->toBeNull();
});

it('liga privada: quem é de fora não vê a liga, os membros nem a classificação', function () {
    $this->actingAs($this->caio)->getJson('/api/leagues/privada')->assertNotFound();
    $this->actingAs($this->caio)->getJson('/api/leagues/privada/members')->assertNotFound();
    $this->actingAs($this->caio)->getJson('/api/leagues/privada/standings')->assertNotFound();

    $this->actingAs($this->bia)->getJson('/api/leagues/privada')->assertOk();
});

it('liga privada: membro comum e gente de fora não editam, não excluem e não geram convite', function () {
    foreach ([$this->bia, $this->caio] as $user) {
        $this->actingAs($user)->patchJson('/api/leagues/privada', ['name' => 'Tomada'])->assertStatusIn([403, 404, 422]);
        $this->actingAs($user)->deleteJson('/api/leagues/privada')->assertForbidden();
        $this->actingAs($user)->postJson('/api/leagues/privada/invite-code')->assertForbidden();
        $this->actingAs($user)->patchJson('/api/leagues/privada/members/ana', ['role' => 'MEMBER'])->assertStatusIn([403, 404, 422]);
    }

    $this->actingAs($this->caio)->deleteJson('/api/leagues/privada/members/bia')->assertStatusIn([403, 404]);

    expect($this->private->fresh()->name)->toBe('Privada')
        ->and($this->private->fresh()->invite_code)->toBe('PRIV01')
        ->and($this->private->hasMember($this->bia))->toBeTrue();
});

it('perfil de outra pessoa não mostra e-mail, papel nem ligas privadas de que eu não participo', function () {
    $profile = $this->actingAs($this->caio)->getJson('/api/users/ana')->assertOk()->json('data');
    expect($profile)->not->toHaveKey('email')->not->toHaveKey('role')->not->toHaveKey('email_verified_at');

    $slugs = collect($this->actingAs($this->caio)->getJson('/api/users/ana/leagues')->assertOk()->json('data'))->pluck('slug');
    expect($slugs)->not->toContain('privada');

    $slugs = collect($this->actingAs($this->bia)->getJson('/api/users/ana/leagues')->assertOk()->json('data'))->pluck('slug');
    expect($slugs)->toContain('privada');
});

it('não equipa prêmio que a pessoa não tem', function () {
    $title = Cosmetic::where('slot', 'TITLE')->whereNotIn('id', $this->caio->cosmetics()->select('cosmetics.id'))->first();

    $this->actingAs($this->caio)->putJson('/api/me/cosmetics/title', ['key' => $title->key])
        ->assertStatusIn([403, 404, 422]);
});

it('não aceita um pedido de amizade que não existe', function () {
    $this->actingAs($this->caio)->postJson('/api/friends/ana/accept')->assertStatusIn([403, 404, 422]);
});

it('dados inválidos dão erro de validação, nunca 500', function () {
    $this->actingAs($this->caio)->getJson('/api/games/nao-existe')->assertNotFound();
    $this->actingAs($this->caio)->putJson('/api/games/nao-existe/shot-call', [])->assertNotFound();
    $this->actingAs($this->caio)->getJson('/api/players/999999999')->assertNotFound();
    $this->actingAs($this->caio)->putJson('/api/fantasy/team', ['players' => 'x'])->assertStatusBelow500();
    $this->actingAs($this->caio)->putJson('/api/fantasy/team', ['players' => [1, 1, 1, 1, 1], 'cestinha_id' => 1])->assertStatusBelow500();
    $this->actingAs($this->caio)->getJson('/api/leagues/search?q='.str_repeat('a', 5000))->assertStatusBelow500();
    $this->actingAs($this->caio)->getJson('/api/friends/search?q=%25%25%25')->assertStatusBelow500();
    $this->actingAs($this->caio)->patchJson('/api/me', ['name' => str_repeat('x', 5000)])->assertUnprocessable();
});
