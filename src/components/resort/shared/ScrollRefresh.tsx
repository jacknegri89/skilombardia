"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";

/** Ricalcola le posizioni quando i font sono pronti: titoli e paragrafi cambiano altezza. */
export function ScrollRefresh() {
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (!active) {
        return;
      }
      // La discesa può creare il suo pin in ritardo: l'ordine va rimesso dall'alto in basso.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, []);
  return null;
}
