<?php

namespace App\Services\Account;

use App\Models\Cosmetic;
use App\Models\User;
use App\Services\Cosmetics\AwardService;
use Illuminate\Support\Facades\DB;

/** Criação de conta, igual para o web (sessão) e para o app (token). */
class AccountRegistration
{
    public function __construct(private AwardService $awards) {}

    /** @param array{name: string, handle: string, email: string, password: string} $data */
    public function register(array $data): User
    {
        // A entrada na Liga Global acontece na criação do usuário (User::booted).
        $user = DB::transaction(function () use ($data) {
            $user = User::create($data);
            // Gatilho de cadastro: libera os prêmios de boas-vindas e já deixa equipados.
            $this->awards->fire($user, Cosmetic::TRIGGER_SIGNUP, equipIfEmpty: true);

            return $user->load(['equippedBanner', 'equippedFrame', 'equippedTitle']);
        });

        // Confirmação de e-mail. Se o envio falhar, a conta fica criada e o link pode ser pedido de novo.
        rescue(fn () => $user->sendEmailVerificationNotification());

        return $user;
    }
}
