"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/ui/useDismiss";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { Legend, TimeSlider } from "./LayerSwitch";
import styles from "./Tools.module.css";
import type { Rig } from "./rig";
import { VehicleChoices } from "./VehicleSwitch";
import { ZoomControls } from "./ZoomControls";

const shortHour = new Intl.DateTimeFormat("it-IT", { weekday: "short", hour: "2-digit", minute: "2-digit" });

/** Sul telefono ora, zoom, mezzo e legenda stanno dietro un solo pulsante. */
export function MapOptions({ rig }: { rig: Rig }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const layer = useExperience((state) => state.layer);
  const hour = useExperience((state) => state.hour);
  const hours = useMeteo((state) => state.data?.hours);
  const later = layer === "meteo" && hour > 0 && hours?.[hour];
  useDismiss(open, root, useCallback(() => setOpen(false), []));

  return (
    <div ref={root} className={styles.options}>
      <button type="button" className={styles.pill} aria-expanded={open} aria-controls="opzioni-mappa" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h10M19 7h2M3 17h2M11 17h10M16 4.5v5M8 14.5v5" /></svg>
        Opzioni{later && <small>{shortHour.format(new Date(later))}</small>}
      </button>
      <div id="opzioni-mappa" className={styles.sheet} hidden={!open}>
        {layer === "meteo" && <div className={styles.hours}><TimeSlider /></div>}
        <div className={styles.row}><span>Zoom</span><ZoomControls rig={rig} /></div>
        <ul className={styles.vehicles} aria-label="Mezzo che percorre la linea"><VehicleChoices /></ul>
        <div className={styles.about}><Legend layer={layer} /></div>
      </div>
    </div>
  );
}
