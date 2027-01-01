"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { useNarrow } from "@/components/ui/useMediaQuery";
import { resorts } from "@/data/resorts";
import type { ResortPhoto } from "@/data/types";
import { useExperience } from "@/store/experience";
import { LayerSwitch } from "./LayerSwitch";
import { MapHints } from "./MapHints";
import styles from "./Map.module.css";
import { MapOptions } from "./MapOptions";
import { createRig } from "./rig";
import { SlopeKey } from "./SlopeKey";
import { StopPanel } from "./StopPanel";
import toolStyles from "./Tools.module.css";
import { TourCard, TourStart } from "./Tour";
import { useMapGestures } from "./useMapGestures";
import { VehicleSwitch } from "./VehicleSwitch";
import { ZoomControls } from "./ZoomControls";

const MapCanvas = dynamic(() => import("./MapCanvas"), { ssr: false });

interface BoundaryProps {
  children: ReactNode;
}

/** Senza WebGL o senza rilievo il sito resta navigabile dall'elenco. */
class MapBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Mappa 3D non disponibile", error);
    useExperience.getState().setProgress(100);
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <div className={styles.fallback}>
        <p className="display">La mappa 3D non è partita</p>
        <p>Il browser non riesce a disegnare la scena. Trovi gli stessi comprensori nell&apos;elenco.</p>
        <TransitionLink href="/comprensori" className={styles.explore}>Apri l&apos;elenco</TransitionLink>
      </div>
    );
  }
}

export function HomeExperience({ covers }: { covers: Record<string, ResortPhoto | null> }) {
  const [rig] = useState(createRig);
  const stage = useRef<HTMLDivElement>(null);
  const phase = useExperience((state) => state.phase);
  const selected = useExperience((state) => state.selected);
  const select = useExperience((state) => state.select);
  const tour = useExperience((state) => state.tour);
  const setTour = useExperience((state) => state.setTour);
  const narrow = useNarrow();
  const touring = tour !== null;
  useMapGestures(stage, rig);

  useEffect(() => () => select(null), [select]);

  useEffect(() => {
    if (!touring) {
      return;
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setTour(null);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [touring, setTour]);

  return (
    <div className={styles.home} data-touring={touring}>
      <h1 className="sr-only">SkiLombardia: mappa 3D dei comprensori sciistici della Lombardia</h1>
      <div
        ref={stage}
        className={styles.stage}
        role="application"
        aria-label="Mappa 3D della Lombardia. Usa le frecce per spostarti."
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- le frecce spostano la mappa
        tabIndex={0}
      >
        <MapBoundary>
          <MapCanvas rig={rig} />
        </MapBoundary>
      </div>

      {phase === "map" && (
        <>
          <nav className={styles.jump} aria-label="Tutti i comprensori">
            <ul>
              {resorts.map((resort) => (
                <li key={resort.slug}>
                  <button type="button" onClick={() => select(resort.slug)}>{resort.name}</button>
                </li>
              ))}
            </ul>
          </nav>
          <div className={styles.hud} data-hidden={Boolean(selected)} inert={Boolean(selected)}>
            <div className={styles.hudLeft}>
              {touring && <TourCard stop={tour} />}
              {!touring && (
                <>
                  <MapHints />
                  <div className={toolStyles.bar}>
                    <TourStart />
                    {narrow && <MapOptions rig={rig} />}
                  </div>
                </>
              )}
              {!(narrow && touring) && <LayerSwitch brief={narrow} />}
            </div>
            {!narrow && (
              <div className={styles.hudRight}>
                <ZoomControls rig={rig} />
                <VehicleSwitch />
              </div>
            )}
          </div>
          {selected && <div className={styles.resortZoom}><ZoomControls rig={rig} /></div>}
          <SlopeKey />
          <StopPanel covers={covers} />
        </>
      )}
    </div>
  );
}
