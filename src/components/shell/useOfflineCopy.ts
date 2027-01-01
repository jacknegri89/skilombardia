"use client";

import { useEffect } from "react";
import { usePreferences } from "@/store/experience";

/** Lascia finire foto, rilievo e mappa prima di chiedere altra rete. */
const SETTLE_MS = 6000;

function savedByPage(): string[] {
  return performance.getEntriesByType("resource").map(({ name }) => name).filter((name) => name.startsWith(window.location.origin));
}

/** Copertina nella misura delle schede dei preferiti. */
function coverOf(slug: string): string {
  return `/_next/image?url=${encodeURIComponent(`/photos/${slug}-1.webp`)}&w=384&q=75`;
}

/** Registra il service worker e tiene sul dispositivo la pagina aperta e le schede preferite. */
export function useOfflineCopy(): void {
  const favourites = usePreferences((state) => state.favourites);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }
    const version = process.env.NEXT_PUBLIC_BUILD_ID ?? "0";
    navigator.serviceWorker.register(`/sw.js?v=${version}`, { updateViaCache: "none" }).catch((error: unknown) => console.warn("Copia offline non disponibile", error));
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }
    const timer = window.setTimeout(() => {
      void navigator.serviceWorker.ready.then(({ active }) => {
        const pages = [window.location.pathname, ...favourites.map((slug) => `/comprensori/${slug}`)];
        active?.postMessage({ pages, files: [...favourites.map(coverOf), ...savedByPage()] });
      });
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [favourites]);
}
