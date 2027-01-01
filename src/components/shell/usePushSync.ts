"use client";

import { useEffect } from "react";
import { syncPush } from "@/components/favourites/pushClient";
import { usePreferences } from "@/store/experience";

/** Chi salva più preferiti di fila provoca una richiesta sola. */
const SETTLE_MS = 4000;

/** Tiene gli avvisi allineati a preferiti e scelte, da qualunque pagina cambino. */
export function usePushSync(): void {
  const favourites = usePreferences((state) => state.favourites);
  const snowCm = usePreferences((state) => state.snowCm);
  const openingPush = usePreferences((state) => state.openingPush);
  const on = usePreferences((state) => state.push !== null);

  useEffect(() => {
    if (!on || process.env.NODE_ENV !== "production") {
      return;
    }
    const timer = window.setTimeout(() => {
      syncPush().catch((error: unknown) => console.warn("Avvisi non aggiornati", error));
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [favourites, snowCm, openingPush, on]);
}
