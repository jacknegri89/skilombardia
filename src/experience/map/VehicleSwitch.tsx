"use client";

import { useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/ui/useDismiss";
import { usePreferences, VEHICLES, type Vehicle } from "@/store/experience";
import styles from "./Map.module.css";

const LABELS: Record<Vehicle, string> = { gatto: "Gatto delle nevi", cabinovia: "Cabinovia", sciatore: "Sciatore" };

function VehicleIcon({ vehicle }: { vehicle: Vehicle }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="var(--abete)" />
      {vehicle === "gatto" && (
        <g>
          <rect x="12" y="29" width="24" height="7" rx="3.5" fill="var(--inchiostro)" stroke="var(--neve)" strokeWidth="1.5" />
          <path d="M14 28V17h13l6 7v4z" fill="var(--segnale)" />
          <path d="M22 19h5l4 5h-9z" fill="var(--neve)" />
          <path d="M37 23l4 10" stroke="var(--larice)" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {vehicle === "cabinovia" && (
        <g>
          <path d="M8 13l32-4" stroke="var(--neve)" strokeWidth="1.8" />
          <path d="M24 11v8" stroke="var(--larice)" strokeWidth="2.5" />
          <rect x="13" y="18" width="22" height="19" rx="5" fill="var(--segnale)" />
          <path d="M16 22h7v7h-7zM25 22h7v7h-7z" fill="var(--neve)" />
        </g>
      )}
      {vehicle === "sciatore" && (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M9 33l30 6" stroke="var(--larice)" strokeWidth="2.6" />
          <path d="M23 35l3-7-7-3 5-8 7 4 4-1" stroke="var(--segnale)" strokeWidth="4" />
          <circle cx="29" cy="12" r="3.6" fill="var(--neve)" />
        </g>
      )}
    </svg>
  );
}

export function VehicleChoices() {
  const vehicle = usePreferences((state) => state.vehicle);
  const setVehicle = usePreferences((state) => state.setVehicle);
  return VEHICLES.map((item) => (
    <li key={item}>
      <button type="button" aria-pressed={item === vehicle} onClick={() => setVehicle(item)}>
        <VehicleIcon vehicle={item} />
        {LABELS[item]}
      </button>
    </li>
  ));
}

export function VehicleSwitch() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const vehicle = usePreferences((state) => state.vehicle);
  useDismiss(open, root, useCallback(() => setOpen(false), []));

  return (
    <div ref={root} className={styles.vehicles} data-open={open}>
      <ul id="veicoli" inert={!open}><VehicleChoices /></ul>
      <button type="button" className={styles.vehicleToggle} aria-expanded={open} aria-controls="veicoli" onClick={() => setOpen(!open)}>
        <VehicleIcon vehicle={vehicle} />
        <span className="display">Cambia mezzo</span>
        <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}
