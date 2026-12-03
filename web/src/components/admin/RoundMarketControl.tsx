"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { buttonClass } from "@/components/ui/button";

/** Abre ou desfaz a abertura do mercado de uma rodada. A API valida tudo; o erro dela aparece embaixo. */
export function RoundMarketControl({
  id,
  number,
  canOpen,
  canClose,
}: {
  id: number;
  number: number;
  canOpen: boolean;
  canClose: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function run(action: "open" | "close") {
    const text =
      action === "open"
        ? `Abrir o mercado da rodada ${number} agora? Todos os jogadores já poderão escalar.`
        : `Fechar o mercado da rodada ${number}? Ele volta a ficar indisponível (os times salvos ficam guardados).`;
    if (!window.confirm(text)) return;

    setPending(true);
    setMessage(null);
    try {
      await api(`/admin/fantasy/rounds/${id}/${action}`, {
        method: "POST",
        body: {},
      });
      setMessage({
        ok: true,
        text: action === "open" ? "Mercado aberto." : "Mercado fechado.",
      });
      router.refresh();
    } catch (e) {
      setMessage({
        ok: false,
        text: e instanceof ApiError ? e.message : "Não deu certo.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {canOpen && (
          <button
            type="button"
            onClick={() => run("open")}
            disabled={pending}
            className={buttonClass("primary", "md", "px-4")}
          >
            {pending ? "Abrindo…" : "Abrir mercado"}
          </button>
        )}
        {canClose && (
          <button
            type="button"
            onClick={() => run("close")}
            disabled={pending}
            className={buttonClass("outline", "md", "px-4")}
          >
            {pending ? "Fechando…" : "Voltar a fechado"}
          </button>
        )}
      </div>
      {message && (
        <p
          role="status"
          className={`text-sm font-bold ${message.ok ? "text-good" : "text-danger"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
