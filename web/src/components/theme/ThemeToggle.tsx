"use client";

import { useSyncExternalStore } from "react";
import { SYSTEM_QUERY, THEME_KEY } from "./ThemeScope";

const listeners = new Set<() => void>();
const isLight = () =>
  document.documentElement.getAttribute("data-theme") === "light";
const isAuto = () => {
  try {
    return localStorage.getItem(THEME_KEY) === "system";
  } catch {
    return false;
  }
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  const obs = new MutationObserver(fn);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => {
    listeners.delete(fn);
    obs.disconnect();
  };
};

/** Bola no trilho: a bola faz o arco e cai na cesta ao ir para o claro; sobe de volta ao voltar. */
export function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);

  const auto = useSyncExternalStore(subscribe, isAuto, () => false);

  function toggleAuto(on: boolean) {
    try {
      localStorage.setItem(THEME_KEY, on ? "system" : light ? "light" : "dark");
    } catch {}
    listeners.forEach((fn) => fn());
    if (on) {
      if (matchMedia(SYSTEM_QUERY).matches)
        document.documentElement.setAttribute("data-theme", "light");
      else document.documentElement.removeAttribute("data-theme");
    }
  }

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.currentTarget.setAttribute("data-anim", "");
    const next = !isLight();
    if (next) document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    try {
      localStorage.setItem(THEME_KEY, next ? "light" : "dark");
    } catch {}
    listeners.forEach((fn) => fn());
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={light}
        aria-label="Tema claro"
        className="theme-toggle inline-flex cursor-pointer overflow-hidden rounded-full border-[3px] border-ink bg-surface p-0 leading-none shadow-hard-sm"
      >
        <svg
          width="96"
          height="36"
          viewBox="0 0 150 56"
          aria-hidden="true"
          className="block"
        >
          <rect
            x="133"
            y="8"
            width="5"
            height="26"
            rx="1.5"
            fill="var(--color-toggle-frame)"
          />
          <path
            d="M93 20A19 4.5 0 0 1 131 20"
            fill="none"
            stroke="var(--color-toggle-frame)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <g className="theme-ball" data-light={light}>
            <circle
              cx="24"
              cy="28"
              r="12"
              stroke="var(--color-ink)"
              strokeWidth="2.5"
              fill="var(--color-toggle-ball)"
            />
            <path
              d="M24 16v24M12 28h24M15 19c5 5 5 13 0 18M33 19c-5 5-5 13 0 18"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
          <g className="theme-net" data-light={light}>
            <path
              d="M93 21L101 47L112 37L123 47L131 21"
              fill="none"
              stroke="var(--color-fg)"
              strokeWidth="2.6"
            />
            <path
              d="M102 24L106 41M122 24L118 41"
              fill="none"
              stroke="var(--color-fg)"
              strokeWidth="2"
            />
          </g>
          <path
            d="M93 20A19 4.5 0 0 0 131 20"
            fill="none"
            stroke="var(--color-toggle-frame)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <label
        className="flex cursor-pointer items-center gap-1 text-xs font-bold text-muted"
        title="Seguir o tema do sistema"
      >
        <input
          type="checkbox"
          checked={auto}
          onChange={(e) => toggleAuto(e.target.checked)}
          className="size-4 cursor-pointer accent-brand"
        />
        Auto
      </label>
    </div>
  );
}
