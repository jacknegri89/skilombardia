"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils } from "three";
import { useExperience } from "@/store/experience";
import { hasCloseView } from "./CloseTerrain";
import type { Rig } from "./rig";
import { loadSlopes, slopeStyle } from "./slopes";

/** Più lontano le piste sarebbero solo un groviglio. */
const FADE = { full: 38, none: 46 };
const WIDTH_PX = { near: 3.4, far: 1.5 };
/** Il bordo stacca le piste nere dal bosco e gli impianti dalla neve; da lontano coprirebbe i colori. */
const EDGE_PX = { near: 1.2, far: 0.55 };
const RETRY_MS = 5000;

/** Regola spessore e trasparenza delle piste con lo zoom e dice all'interfaccia quando si vedono. */
export function SlopeWatch({ rig }: { rig: Rig }) {
  const closeView = useMemo(() => hasCloseView(), []);
  const request = useRef({ ready: false, next: 0 });
  useEffect(() => () => useExperience.getState().setSlopesShown(false), []);

  useFrame(({ size }) => {
    const { phase, selected, tour, slopesShown, setSlopesShown } = useExperience.getState();
    const opacity = 1 - MathUtils.smoothstep(rig.distance, FADE.full, FADE.none);
    slopeStyle.uScreen.value.set(size.width, size.height);
    slopeStyle.uOpacity.value = opacity;
    const away = MathUtils.smoothstep(rig.distance, 10, FADE.full);
    slopeStyle.uWidth.value = MathUtils.lerp(WIDTH_PX.near, WIDTH_PX.far, away);
    slopeStyle.uEdge.value = MathUtils.lerp(EDGE_PX.near, EDGE_PX.far, away);

    // Il volo d'apertura parte da vicino: finché la camera vola da sola non è uno zoom di chi guarda.
    const chosen = selected !== null || (closeView && (tour !== null || !rig.locked));
    const near = phase === "map" && opacity > 0.4 && chosen;
    const state = request.current;
    if (near && !state.ready && performance.now() > state.next) {
      state.next = performance.now() + RETRY_MS;
      loadSlopes().then(() => { state.ready = true; }, (error: unknown) => console.error("Piste non disegnate", error));
    }
    const shown = near && state.ready;
    if (shown !== slopesShown) {
      setSlopesShown(shown);
    }
  });
  return null;
}
