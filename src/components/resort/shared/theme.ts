import type { CSSProperties } from "react";

/** Accetta proprietà personalizzate CSS senza ripetere il cast in ogni componente. */
export function cssVars(vars: Record<`--${string}`, string | number>): CSSProperties {
  return vars as CSSProperties;
}
