import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { serverApi } from "@/lib/server-api";
import { TabSkeleton, EmptyState } from "@/components/profile/TabStates";
import { RoundMarketControl } from "@/components/admin/RoundMarketControl";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Moderação do mercado" };

type AdminRound = {
  id: number;
  number: number;
  status: "UPCOMING" | "OPEN" | "LOCKED" | "SETTLING" | "SETTLED";
  starts_at: string;
  ends_at: string;
  lock_at: string | null;
  prices: number;
  teams: number;
  previous_status: string | null;
  can_open: boolean;
  can_close: boolean;
};

const statusLabel: Record<AdminRound["status"], string> = {
  UPCOMING: "Aguardando",
  OPEN: "Aberto",
  LOCKED: "Fechado (jogos rolando)",
  SETTLING: "Apurando",
  SETTLED: "Apurado",
};

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export default function AdminMarketPage() {
  return (
    <div className="flex flex-col gap-6 px-4 pt-6 sm:px-0">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl">MERCADO DO FANTASY</h1>
        <p className="text-muted">
          Abra o mercado de uma rodada antes da abertura oficial para conferir
          preços, médias e montar times. Quando a rodada anterior for apurada, o
          sistema abre a seguinte sozinho e recalcula os preços e os times já
          salvos. Horários em Brasília.
        </p>
      </header>
      <Suspense fallback={<TabSkeleton />}>
        <Rounds />
      </Suspense>
    </div>
  );
}

async function Rounds() {
  const me = await requireUser();
  if (me.role !== "admin") notFound();

  const { data: rounds } = await serverApi<{ data: AdminRound[] }>(
    "/admin/fantasy/rounds",
  );
  if (rounds.length === 0)
    return (
      <EmptyState title="SEM RODADAS">
        Nenhuma rodada pendente na temporada atual.
      </EmptyState>
    );

  return (
    <ul className="flex flex-col gap-2">
      {rounds.map((round) => (
        <li
          key={round.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-ink bg-panel p-4"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-2">
              <span className="font-display text-xl">
                RODADA {round.number}
              </span>
              <span
                className={`rounded-full border-2 border-ink px-2 text-xs font-extrabold ${round.status === "OPEN" ? "bg-lime text-ink" : "bg-surface text-fg"}`}
              >
                {statusLabel[round.status]}
              </span>
            </span>
            <span className="text-sm text-muted">
              Jogos de {when(round.starts_at)} a {when(round.ends_at)} · fecha{" "}
              {when(round.lock_at)}
            </span>
            <span className="text-sm text-subtle">
              {round.prices} preço(s) · {round.teams} time(s) salvo(s)
              {round.status === "UPCOMING" &&
                round.previous_status &&
                round.previous_status !== "SETTLED" &&
                " · preços provisórios até a rodada anterior ser apurada"}
            </span>
          </div>
          <div className="flex flex-wrap items-start justify-end gap-2">
            {(round.status === "OPEN" || round.prices > 0) && (
              <Link
                href="/time"
                className={buttonClass("outline", "md", "px-4")}
              >
                Ver mercado
              </Link>
            )}
            <RoundMarketControl
              id={round.id}
              number={round.number}
              canOpen={round.can_open}
              canClose={round.can_close}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
