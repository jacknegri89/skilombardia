"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { IUniform } from "three";
import { isRunning } from "@/lib/openings";
import { useOpenings } from "@/store/openings";
import { buildLifts } from "./lifts";
import { DEFAULT_INKS, type Inks, type Look } from "./mountainMaterial";
import type { Mountain } from "./mountain";
import { buildVillage, type Setting, type Village as VillageData } from "./houses";

/** Quando si costruiscono le case e quando gli impianti, dopo il terreno. */
const HOUSES_AFTER_MS = 200;
const LIFTS_AFTER_MS = 450;
/** Durata della comparsa, in secondi. */
const APPEAR_S = 0.7;

interface VillageProps {
  slug: string;
  mountain: Mountain;
  village: VillageData;
  /** Quante case al massimo: il file le elenca dalla più vicina alle piste. */
  count: number;
  /** Ingrandimento di case e impianti, perché non si riducano a un pixel. */
  swell: { houses: number; lifts: number };
  width: number;
  rise: number;
  groundAt: (u: number, v: number, elevation: number) => number;
  day: IUniform<number>;
  look?: Look;
  inks?: Inks;
  /** Raggio in uv oltre il quale il modello è tagliato; 0 se è intero. */
  round?: number;
  still: boolean;
}

/** Paesi e impianti veri di OpenStreetMap: le case in un disegno, gli impianti in tre. */
export function Village({ slug, mountain, village, count, swell, width, rise, groundAt, day, look = "satellite", inks = DEFAULT_INKS, round = 0, still }: VillageProps) {
  const clock = useRef(0);
  const shown = useRef({ houses: 0, lifts: 0 });
  // Costruire tutto insieme fermerebbe la pagina sui telefoni: terreno, poi case, poi impianti.
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const timers = [window.setTimeout(() => setStage(1), HOUSES_AFTER_MS), window.setTimeout(() => setStage(2), LIFTS_AFTER_MS)];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const { setting, isShown } = useMemo(() => {
    const { elevationAt, model } = mountain;
    const place: Setting = { width, extent: model.extent, rise, elevationAt, groundAt: (u, v) => groundAt(u, v, elevationAt(u, v)) };
    return { setting: place, isShown: ({ u, v }: { u: number; v: number }) => round === 0 || Math.hypot(u - 0.5, v - 0.5) < round * 0.97 };
  }, [mountain, width, rise, groundAt, round]);
  const housesDue = stage > 0;
  const liftsDue = stage > 1;
  const houses = useMemo(() => {
    if (!housesDue) {
      return null;
    }
    return buildVillage(village.houses.filter(isShown).slice(0, count), setting, swell.houses, look, inks);
  }, [housesDue, village, isShown, count, setting, swell, look, inks]);
  const lifts = useMemo(() => {
    if (!liftsDue) {
      return null;
    }
    return buildLifts(village.lifts.filter(({ points }) => points.every(isShown)), setting, swell.lifts, look, inks);
  }, [liftsDue, village, isShown, setting, swell, look, inks]);

  useEffect(
    () => () => {
      if (houses) {
        houses.mesh.geometry.dispose();
        houses.mesh.material.dispose();
        houses.mesh.dispose();
        houses.lights.geometry.dispose();
        houses.lights.material.dispose();
      }
    },
    [houses],
  );
  useEffect(
    () => () => {
      if (lifts) {
        for (const { geometry, material } of [lifts.poles, lifts.cables, lifts.cabins]) {
          geometry.dispose();
          material.dispose();
        }
        lifts.poles.dispose();
      }
    },
    [lifts],
  );

  useFrame(({ gl }, delta) => {
    const step = Math.min(delta, 0.05) / APPEAR_S;
    if (houses) {
      shown.current.houses = Math.min(1, shown.current.houses + step);
      houses.uniforms.uDay.value = day.value;
      houses.uniforms.uFade.value = shown.current.houses;
      houses.light(day.value, gl.domElement.height / 2);
    }
    if (!lifts) {
      return;
    }
    shown.current.lifts = Math.min(1, shown.current.lifts + step);
    lifts.uniforms.uDay.value = day.value;
    lifts.fade(shown.current.lifts);
    // Cabine e seggiole si fermano quando il gestore dice che è tutto chiuso.
    const opening = useOpenings.getState().data?.resorts[slug];
    if (!still && (!opening || isRunning(opening))) {
      clock.current += Math.min(delta, 0.1);
      lifts.move(clock.current);
    }
  });

  return (
    <>
      {houses && (
        <>
          <primitive object={houses.mesh} />
          <primitive object={houses.lights} />
        </>
      )}
      {lifts && (
        <>
          <primitive object={lifts.poles} />
          <primitive object={lifts.cables} />
          <primitive object={lifts.cabins} />
        </>
      )}
    </>
  );
}
