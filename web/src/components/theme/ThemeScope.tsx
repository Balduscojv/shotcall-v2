"use client";

import { useEffect } from "react";

export const THEME_KEY = "clutchcall-theme";
/** Valores salvos: "light", "dark" ou "system" (segue o sistema, só se a pessoa ativar). */
export const SYSTEM_QUERY = "(prefers-color-scheme: light)";

/** Roda antes da pintura (script inline), então o tema salvo aparece sem piscar. */
const BOOT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||(t==="system"&&matchMedia("${SYSTEM_QUERY}").matches))document.documentElement.setAttribute("data-theme","light")}catch(e){}`;

function apply(light: boolean) {
  if (light) document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
}

/**
 * Aplica o tema salvo só dentro da área logada. Ao sair dela (logout, landing),
 * o atributo é removido e as páginas públicas voltam ao escuro.
 */
export function ThemeScope() {
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {}
    const mq = matchMedia(SYSTEM_QUERY);
    if (saved === "light" || (saved === "system" && mq.matches)) apply(true);

    // Com "seguir o sistema" ativo, acompanha a mudança do sistema ao vivo.
    const onChange = () => {
      try {
        if (localStorage.getItem(THEME_KEY) === "system") apply(mq.matches);
      } catch {}
    };
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      document.documentElement.removeAttribute("data-theme");
    };
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
