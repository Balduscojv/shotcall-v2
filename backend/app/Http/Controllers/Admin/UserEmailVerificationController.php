<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Auth\Events\Verified;

/** Confirmação manual de e-mail pela moderação (quando o link não chega ao usuário). */
class UserEmailVerificationController extends Controller
{
    /** POST admin/users/{handle}/verify-email — grava o horário da confirmação. Idempotente. */
    public function store(User $user): UserResource
    {
        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            // Mesmo evento do link do e-mail: dispara as missões que dependem de e-mail confirmado.
            event(new Verified($user));
        }

        return new UserResource($user);
    }
}
