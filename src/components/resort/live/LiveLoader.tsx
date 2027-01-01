"use client";

import { useEffect } from "react";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";

/** Chiede meteo e aperture una volta per pagina, qualunque blocco lo mostri. */
export function LiveLoader() {
  const loadMeteo = useMeteo((state) => state.load);
  const loadOpenings = useOpenings((state) => state.load);
  useEffect(() => {
    void loadMeteo();
    void loadOpenings();
  }, [loadMeteo, loadOpenings]);
  return null;
}
