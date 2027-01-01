"use client";

import styles from "./Map.module.css";
import { clampDistance, type Rig } from "./rig";

export function ZoomControls({ rig }: { rig: Rig }) {
  const zoom = (factor: number) => {
    if (!rig.locked) {
      rig.handled = true;
      rig.distance = clampDistance(rig, rig.distance * factor);
    }
  };
  return (
    <fieldset className={styles.zoom} aria-label="Zoom della mappa">
      <button type="button" onClick={() => zoom(0.8)} aria-label="Avvicina">+</button>
      <button type="button" onClick={() => zoom(1.25)} aria-label="Allontana">−</button>
    </fieldset>
  );
}
