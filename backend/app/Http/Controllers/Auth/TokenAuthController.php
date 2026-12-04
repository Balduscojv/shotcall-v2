<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Account\AccountRegistration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Login por token (Sanctum) para o app mobile, que não tem o cookie de sessão do Next.
 * O app guarda o token no aparelho e manda em "Authorization: Bearer". O web continua no AuthController.
 */
class TokenAuthController extends Controller
{
    /** POST /auth/token { email, password, device_name } → { token, data: usuário } */
    public function store(LoginRequest $request): JsonResponse
    {
        $request->validate(['device_name' => ['required', 'string', 'max:255']]);

        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'E-mail ou senha não conferem.']);
        }

        $token = $user->createToken($request->input('device_name'))->plainTextToken;
        $user->load(['equippedBanner', 'equippedFrame', 'equippedTitle']);

        return (new UserResource($user))->additional(['token' => $token])->response()->setStatusCode(200);
    }

    /** POST /auth/token/register { name, handle, email, password, device_name } → 201 { token, data: usuário } */
    public function register(RegisterRequest $request, AccountRegistration $accounts): JsonResponse
    {
        $request->validate(['device_name' => ['required', 'string', 'max:255']]);

        $user = $accounts->register($request->validated());
        $token = $user->createToken($request->input('device_name'))->plainTextToken;

        return (new UserResource($user))->additional(['token' => $token])->response()->setStatusCode(201);
    }

    /** DELETE /auth/token: sai deste aparelho (revoga só o token usado na requisição). */
    public function destroy(Request $request): Response
    {
        $token = $request->user()->currentAccessToken();
        // Pela sessão do web não há token de verdade para apagar; quem sai por lá usa /auth/logout.
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->noContent();
    }
}
