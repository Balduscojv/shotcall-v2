<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FantasyTeam;
use App\Models\PlayerPrice;
use App\Models\Round;
use App\Models\Season;
use App\Services\Fantasy\FantasyMarket;
use Illuminate\Http\JsonResponse;

/** Abertura manual do mercado do fantasy pela moderação (rota protegida por role:admin). */
class FantasyRoundController extends Controller
{
    public function __construct(private FantasyMarket $market) {}

    /** GET admin/fantasy/rounds — rodadas da temporada atual que ainda não foram apuradas, mais a última apurada. */
    public function index(): JsonResponse
    {
        $season = Season::latest('starts_at')->first();
        $rounds = $season
            ? Round::where('season_id', $season->id)->whereNot('market_status', Round::SETTLED)->orderBy('starts_at')->limit(8)->get()
            : collect();

        return response()->json(['data' => $rounds->map(fn (Round $r) => $this->view($r))->values()]);
    }

    /** POST admin/fantasy/rounds/{round}/open */
    public function open(Round $round): JsonResponse
    {
        abort_unless($round->market_status === Round::UPCOMING, 422, 'Só dá para abrir uma rodada que ainda está fechada (aguardando).');
        $blocking = $this->openEarlier($round);
        if ($blocking !== null) {
            abort(422, "A rodada {$blocking->number} ainda está com o mercado aberto. Espere ela fechar antes de abrir esta.");
        }

        $priced = $this->market->openManually($round);

        return response()->json(['data' => $this->view($round->fresh()), 'meta' => ['priced' => $priced]]);
    }

    /** POST admin/fantasy/rounds/{round}/close — desfaz a abertura (volta a "aguardando"). */
    public function close(Round $round): JsonResponse
    {
        abort_unless($round->market_status === Round::OPEN, 422, 'Só dá para fechar uma rodada com o mercado aberto.');

        $this->market->revertToUpcoming($round);

        return response()->json(['data' => $this->view($round->fresh())]);
    }

    private function openEarlier(Round $round): ?Round
    {
        return Round::where('season_id', $round->season_id)->where('starts_at', '<', $round->starts_at)
            ->where('market_status', Round::OPEN)->first();
    }

    /** @return array<string, mixed> */
    private function view(Round $round): array
    {
        $previous = $round->previous();

        return [
            'id' => $round->id,
            'number' => $round->number,
            'status' => $round->market_status,
            'starts_at' => $round->starts_at->toIso8601String(),
            'ends_at' => $round->ends_at->toIso8601String(),
            'lock_at' => $this->market->lockAt($round)?->toIso8601String(),
            'prices' => PlayerPrice::where('round_id', $round->id)->count(),
            'teams' => FantasyTeam::where('round_id', $round->id)->count(),
            'previous_status' => $previous?->market_status,
            'can_open' => $round->market_status === Round::UPCOMING && $this->openEarlier($round) === null,
            'can_close' => $round->market_status === Round::OPEN,
        ];
    }
}
