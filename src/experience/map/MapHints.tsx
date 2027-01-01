"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./Map.module.css";

const HINT_SECONDS = 9;
const HINT_DELAY_MS = 2600;

/** Il suggerimento compare una volta sola per visita. */
let seen = false;

export function MapHints() {
  const [visible, setVisible] = useState(false);
  const selected = useExperience((state) => state.selected);
  // Chi ha già dei preferiti sa usare la mappa: gli spetta l'avviso neve, non il suggerimento.
  const expert = usePreferences((state) => state.favourites.length > 0);

  useEffect(() => {
    if (seen) {
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), HINT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (selected || visible) {
      seen = true;
    }
  }, [selected, visible]);

  if (!visible || selected || expert) {
    return null;
  }
  const close = () => setVisible(false);

  return (
    <aside className={styles.hint} style={{ "--hint-time": `${HINT_SECONDS}s` } as CSSProperties}>
      <p><strong>Tocca una tappa</strong> per vederla in 3D con piste, neve e skipass. Trascina la mappa e il mezzo ti raggiunge.</p>
      <button type="button" onClick={close} aria-label="Chiudi il suggerimento">×</button>
      <span className={styles.hintBar} onAnimationEnd={close} />
    </aside>
  );
}
