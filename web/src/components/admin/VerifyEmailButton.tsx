"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { buttonClass } from "@/components/ui/button";

/** Confirma o e-mail na mão (grava o horário). Quando já confirmado, mostra a data. */
export function VerifyEmailButton({
  handle,
  name,
  verifiedAt,
}: {
  handle: string;
  name: string;
  verifiedAt: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (verifiedAt) {
    return (
      <span
        className="inline-flex h-11 items-center text-sm font-bold text-good"
        title={new Date(verifiedAt).toLocaleString("pt-BR")}
      >
        E-mail confirmado em {new Date(verifiedAt).toLocaleDateString("pt-BR")}
      </span>
    );
  }

  async function confirm() {
    if (!window.confirm(`Confirmar o e-mail de ${name} manualmente?`)) return;
    setPending(true);
    setError(null);
    try {
      await api(`/admin/users/${encodeURIComponent(handle)}/verify-email`, {
        method: "POST",
        body: {},
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não deu certo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={confirm}
        disabled={pending}
        className={buttonClass("outline", "md", "px-4")}
      >
        {pending ? "Confirmando…" : "Confirmar e-mail"}
      </button>
      {error && (
        <p role="status" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
