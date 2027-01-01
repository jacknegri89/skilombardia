"use client";

import type { CSSProperties } from "react";
import { useExperience } from "@/store/experience";
import styles from "./SlopeKey.module.css";
import { SLOPE_KINDS } from "./slopeKinds";

/** Legenda di piste e impianti: c'è solo quando la mappa li disegna. */
export function SlopeKey() {
  const shown = useExperience((state) => state.slopesShown);
  if (!shown) {
    return null;
  }
  return (
    <aside className={styles.key} aria-label="Legenda di piste e impianti">
      <ul>
        {SLOPE_KINDS.map(({ label, color, casing }) => (
          <li key={label}><i style={{ "--linea": color, "--bordo": casing } as CSSProperties} />{label}</li>
        ))}
      </ul>
      <p>Tracciati © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap<span className="sr-only"> (nuova scheda)</span></a></p>
    </aside>
  );
}
