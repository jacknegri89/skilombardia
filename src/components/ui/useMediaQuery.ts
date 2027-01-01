"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MOTION_REDUCED } from "@/lib/gsap";

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** Telefono coricato: poca altezza, i pannelli stanno di lato. Stessa condizione nei fogli di stile. */
export const LOW_LANDSCAPE = "(max-height: 32.5rem) and (orientation: landscape)";
/** Poco spazio per i comandi della mappa: si usa la versione compatta. */
const NARROW = `(max-width: 47.5rem), ${LOW_LANDSCAPE}`;

export function useNarrow(): boolean {
  return useMediaQuery(NARROW);
}

export function useReducedMotion(): boolean {
  return useMediaQuery(MOTION_REDUCED);
}

/** Lettura puntuale, per i callback che non devono provocare un render. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia(MOTION_REDUCED).matches;
}
