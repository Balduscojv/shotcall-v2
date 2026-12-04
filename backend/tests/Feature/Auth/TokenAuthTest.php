<?php

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Password;

// App mobile: sem cabeçalho Origin, então o Sanctum não liga a sessão e só vale o token Bearer.
beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
    $this->bia = User::factory()->create(['email' => 'bia@exemplo.com', 'password' => 'segredo123']);
});

/** Faz login pelo app e devolve o token em texto. */
function tokenLogin(string $device = 'iPhone da Bia', string $email = 'bia@exemplo.com', string $password = 'segredo123'): string
{
    return test()->postJson('/api/auth/token', ['email' => $email, 'password' => $password, 'device_name' => $device])
        ->assertOk()->json('token');
}

/** Cada requisição de teste resolve o usuário de novo, como faria uma requisição real do app. */
function asDevice(string $token)
{
    app('auth')->forgetGuards();

    return test()->withToken($token);
}

it('entra com e-mail e senha, recebe token e usa a API com ele, sem sessão', function () {
    $res = $this->postJson('/api/auth/token', ['email' => 'BIA@exemplo.com', 'password' => 'segredo123', 'device_name' => 'iPhone da Bia'])
        ->assertOk()->assertJsonPath('data.id', $this->bia->id);

    expect($res->json('token'))->toBeString()->not->toBeEmpty()
        ->and($res->getCookie(config('session.cookie'), false))->toBeNull()
        ->and($this->bia->tokens()->pluck('name')->all())->toBe(['iPhone da Bia']);

    asDevice($res->json('token'))->getJson('/api/me')->assertOk()->assertJsonPath('data.id', $this->bia->id);
});

it('recusa senha errada e e-mail desconhecido sem criar token', function () {
    $this->postJson('/api/auth/token', ['email' => 'bia@exemplo.com', 'password' => 'errada', 'device_name' => 'x'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->postJson('/api/auth/token', ['email' => 'ninguem@exemplo.com', 'password' => 'segredo123', 'device_name' => 'x'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');

    expect($this->bia->tokens()->count())->toBe(0);
});

it('cria a conta pelo app e já devolve o token, sem sessão', function () {
    $res = $this->postJson('/api/auth/token/register', [
        'name' => 'Caio Lima',
        'handle' => '@Caio_L',
        'email' => 'Caio@Exemplo.com',
        'password' => 'segredo123',
        'device_name' => 'Pixel do Caio',
    ])->assertCreated()->assertJsonPath('data.handle', 'caio_l');

    $caio = User::where('email', 'caio@exemplo.com')->firstOrFail();
    expect($res->json('token'))->toBeString()->not->toBeEmpty()
        ->and($res->getCookie(config('session.cookie'), false))->toBeNull()
        ->and($caio->tokens()->pluck('name')->all())->toBe(['Pixel do Caio']);

    asDevice($res->json('token'))->getJson('/api/me')->assertOk()->assertJsonPath('data.id', $caio->id);
});

it('recusa cadastro pelo app com @ ou e-mail que já existem', function () {
    $this->postJson('/api/auth/token/register', [
        'name' => 'Outra Bia',
        'handle' => $this->bia->handle,
        'email' => 'bia@exemplo.com',
        'password' => 'segredo123',
        'device_name' => 'x',
    ])->assertUnprocessable()->assertJsonValidationErrors(['handle', 'email']);
});

it('exclui a conta pelo app só com o token', function () {
    $phone = tokenLogin('iPhone');

    asDevice($phone)->deleteJson('/api/me', ['password' => 'segredo123'])->assertNoContent();

    expect(User::find($this->bia->id))->toBeNull();
    asDevice($phone)->getJson('/api/me')->assertUnauthorized();
});

it('exige o nome do aparelho', function () {
    $this->postJson('/api/auth/token', ['email' => 'bia@exemplo.com', 'password' => 'segredo123'])
        ->assertUnprocessable()->assertJsonValidationErrors('device_name');
});

it('sair revoga só o token deste aparelho', function () {
    $phone = tokenLogin('iPhone');
    $tablet = tokenLogin('iPad');

    asDevice($phone)->deleteJson('/api/auth/token')->assertNoContent();

    asDevice($phone)->getJson('/api/me')->assertUnauthorized();
    asDevice($tablet)->getJson('/api/me')->assertOk();
});

it('trocar a senha pelo app derruba os outros aparelhos e mantém este', function () {
    $phone = tokenLogin('iPhone');
    $tablet = tokenLogin('iPad');

    asDevice($phone)->putJson('/api/me/password', ['current_password' => 'segredo123', 'password' => 'novasenha1', 'password_confirmation' => 'novasenha1'])
        ->assertNoContent();

    asDevice($phone)->getJson('/api/me')->assertOk();
    asDevice($tablet)->getJson('/api/me')->assertUnauthorized();
});

it('trocar a senha pelo site derruba todos os aparelhos', function () {
    $phone = tokenLogin('iPhone');

    $this->withHeader('Origin', 'http://localhost:3000')->actingAs($this->bia, 'web')
        ->putJson('/api/me/password', ['current_password' => 'segredo123', 'password' => 'novasenha1', 'password_confirmation' => 'novasenha1'])
        ->assertNoContent();

    expect($this->bia->tokens()->count())->toBe(0);
    asDevice($phone)->withoutHeader('Origin')->getJson('/api/me')->assertUnauthorized();
});

it('redefinir a senha pelo e-mail derruba todos os aparelhos', function () {
    $phone = tokenLogin('iPhone');

    $this->postJson('/api/auth/reset-password', [
        'token' => Password::createToken($this->bia),
        'email' => 'bia@exemplo.com',
        'password' => 'novasenha1',
        'password_confirmation' => 'novasenha1',
    ])->assertOk();

    expect($this->bia->tokens()->count())->toBe(0);
    asDevice($phone)->getJson('/api/me')->assertUnauthorized();
});
