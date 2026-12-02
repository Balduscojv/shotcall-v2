import Link from "next/link";

export function Ball({ size = 36, stroke = 5 }: { size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="38" fill="#FF5A1F" stroke="#0A0A0A" strokeWidth={stroke} />
      <path
        d="M42 4v76M4 42h76M15 15c14 12 14 42 0 54M69 15c-14 12-14 42 0 54"
        fill="none"
        stroke="#0A0A0A"
        strokeWidth={stroke - 0.5}
      />
    </svg>
  );
}

/** Marca do ClutchCall: tabela com contorno vermelho, bola laranja e rede em CC. Arquivo em public/brand. */
export function LogoMark({ height = 36 }: { height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/clutchcall-logo.png" alt="" aria-hidden="true" height={height} width={Math.round((height * 680) / 607)} style={{ height, width: "auto" }} />
  );
}

/** compact: em tela estreita mostra só a bola (cabeçalho da área logada, com o menu ao lado). */
export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-fg no-underline" aria-label="ClutchCall, início">
      <LogoMark />
      <span className={`font-display text-xl sm:text-2xl ${compact ? "hidden min-[440px]:inline" : ""}`}>
        CLUTCH<span className="text-brand">CALL</span>
      </span>
    </Link>
  );
}
