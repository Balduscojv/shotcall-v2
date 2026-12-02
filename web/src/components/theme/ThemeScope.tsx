"use client";

import { useEffect } from "react";

export const THEME_KEY = "clutchcall-theme";

/** Roda antes da pintura (script inline), então o tema salvo aparece sem piscar. */
const BOOT = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.setAttribute("data-theme","light")}catch(e){}`;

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
    if (saved === "light") document.documentElement.setAttribute("data-theme", "light");
    return () => document.documentElement.removeAttribute("data-theme");
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
