"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { LOW_LANDSCAPE, useMediaQuery, useNarrow } from "@/components/ui/useMediaQuery";
import { gsap, MOTION_REDUCED } from "@/lib/gsap";
import { useExperience } from "@/store/experience";
import { mapRelief } from "./RegionTerrain";
import { toWorld, type RegionData, type Stop } from "./region";
import { clampDistance, clampFocus, INTRO_VIEW, MAP_HEIGHT, MAP_PITCH, mapView, type Rig } from "./rig";
import { pointAt, trip, type Track } from "./trip";

interface View {
  x: number;
  y: number;
  z: number;
  distance: number;
  pitch: number;
  yaw: number;
}

const DRAG_FRICTION = 3.6;
/** Inquadratura di una tappa: bassa e vicina, con la montagna spostata a sinistra del pannello. */
const STOP_VIEW = { distance: 9.6, pitch: 0.6 };
const STOP_ORBIT = 0.045;
const STOP_RELIEF = 0.68;
const PANEL_SHIFT = 0.17;
/** Sul telefono la scheda è bassa: il paese resta visibile sopra. */
const BRIEF_SHIFT = 0.1;
/** Quanto la camera resta sopra il terreno di un comprensorio. */
const CLEARANCE = 0.45;
/** Avvicinandosi lo sguardo si alza, o i dossi davanti coprirebbero il paese. */
const STEEP = { pitch: 1, from: 9, to: 3.5 };
/** La scheda sta di lato: stesse condizioni di `.stop` in Controls.module.css. */
const PANEL_BESIDE = `(min-width: 56.2rem), ${LOW_LANDSCAPE}`;
/** Inquadratura del giro guidato: abbastanza vicina da vedere il veicolo salire. */
const TOUR_VIEW = { wide: 30, narrow: 40, pitch: 0.74 };
/** Sul telefono la scheda del giro copre il fondo: il veicolo sale un po' sopra il centro. */
const TOUR_SHIFT = 0.1;
/** All'ingresso il cumulo di neve copre il fondo: l'orizzonte sale. */
const INTRO_SHIFT = 0.12;
const TOUR_LOOK = 0.8;

let flight: gsap.core.Timeline | null = null;

function flyTo(rig: Rig, view: View, duration: number, ease: string) {
  // Un volo interrotto non deve sbloccare la camera a metà del successivo.
  flight?.kill();
  rig.locked = true;
  // L'orbita attorno a una tappa accumula giri: senza questo la camera li srotolerebbe tutti.
  rig.yaw = MathUtils.euclideanModulo(rig.yaw + Math.PI, Math.PI * 2) - Math.PI;
  rig.velocity.x = 0;
  rig.velocity.z = 0;
  let seconds = duration;
  if (window.matchMedia(MOTION_REDUCED).matches) {
    seconds = 0;
  }
  const timeline = gsap.timeline({ defaults: { duration: seconds, ease }, onComplete: () => { rig.locked = false; } });
  timeline.to(rig.focus, { x: view.x, y: view.y, z: view.z }, 0);
  timeline.to(rig, { distance: view.distance, pitch: view.pitch, yaw: view.yaw }, 0);
  flight = timeline;
}

/** Si guarda dalla base verso la cima: il versante sciabile sta di fronte. */
function headingOf({ resort }: Stop): number {
  const [baseX, baseZ] = toWorld(resort.base);
  const [topX, topZ] = toWorld(resort.top);
  const yaw = Math.atan2(baseX - topX, baseZ - topZ);
  return MathUtils.clamp(yaw, -1.5, 1.5);
}

export function CameraRig({ rig, stops, track, heightAt }: { rig: Rig; stops: Stop[]; track: Track; heightAt: RegionData["heightAt"] }) {
  const camera = useThree((state) => state.camera);
  const phase = useExperience((state) => state.phase);
  const selected = useExperience((state) => state.selected);
  const touring = useExperience((state) => state.tour !== null);
  const beside = useMediaQuery(PANEL_BESIDE);
  const narrow = useNarrow();
  const previousPhase = useRef<string | null>(null);
  const previousSelected = useRef<string | null>(null);
  const position = useRef(new Vector3());
  const look = useRef(new Vector3());
  const sway = useRef({ x: 0, y: 0 });
  const shift = useRef({ x: 0, y: INTRO_SHIFT });

  useEffect(() => {
    const home = mapView(window.innerWidth / window.innerHeight);
    const before = previousPhase.current;
    previousPhase.current = phase;
    if (phase !== "map" || before === "map") {
      return;
    }
    if (before === null) {
      // Ritorno da un'altra pagina: si riparte dalla mappa, senza volo iniziale.
      rig.focus.set(home.x, home.y, home.z);
      rig.distance = home.distance * 1.18;
      rig.pitch = 1.05;
      rig.yaw = 0;
      flyTo(rig, home, 1.8, "neve");
      return;
    }
    flyTo(rig, home, 3.4, "valanga");
  }, [phase, rig]);

  useEffect(() => {
    const before = previousSelected.current;
    previousSelected.current = selected;
    const stop = stops.find((item) => item.resort.slug === selected);
    rig.anchor = null;
    rig.handled = false;
    if (stop) {
      const { x, z } = stop.centre;
      rig.anchor = { x, z };
      const y = stop.centre.y * STOP_RELIEF;
      flyTo(rig, { x, y, z, ...STOP_VIEW, yaw: headingOf(stop) }, 2.4, "neve");
      return;
    }
    if (before) {
      const home = mapView(window.innerWidth / window.innerHeight);
      flyTo(rig, { ...home, x: rig.focus.x, z: rig.focus.z, distance: home.distance * 0.72 }, 1.7, "neve");
    }
  }, [selected, stops, rig]);

  useEffect(() => {
    if (!touring) {
      return;
    }
    let distance = TOUR_VIEW.narrow;
    if (window.matchMedia(PANEL_BESIDE).matches) {
      distance = TOUR_VIEW.wide;
    }
    const { x, y, z } = pointAt(track, trip.at, new Vector3());
    flyTo(rig, { x, y: y * TOUR_LOOK, z, distance, pitch: TOUR_VIEW.pitch, yaw: 0 }, 1.6, "neve");
  }, [touring, track, rig]);

  useEffect(() => () => void flight?.kill(), []);

  useFrame(({ clock, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!rig.locked && !rig.dragging) {
      rig.focus.x += rig.velocity.x * dt;
      rig.focus.z += rig.velocity.z * dt;
      const friction = Math.exp(-DRAG_FRICTION * dt);
      rig.velocity.x *= friction;
      rig.velocity.z *= friction;
    }
    if (touring && !rig.locked) {
      const ahead = pointAt(track, trip.at, look.current);
      rig.focus.x = MathUtils.damp(rig.focus.x, ahead.x, 3.2, dt);
      rig.focus.y = MathUtils.damp(rig.focus.y, ahead.y * TOUR_LOOK, 3.2, dt);
      rig.focus.z = MathUtils.damp(rig.focus.z, ahead.z, 3.2, dt);
    } else if (phase === "map" && !selected && !rig.locked) {
      rig.focus.y = MathUtils.damp(rig.focus.y, MAP_HEIGHT, 2.5, dt);
      rig.pitch = MathUtils.damp(rig.pitch, MAP_PITCH, 2.5, dt);
    } else if (selected && rig.handled && !rig.locked) {
      // Lo sguardo segue il terreno, o spostandosi si finirebbe dentro un versante.
      rig.focus.y = MathUtils.damp(rig.focus.y, heightAt(rig.focus.x, rig.focus.z) * mapRelief.value, 3, dt);
      const close = 1 - MathUtils.smoothstep(rig.distance, STEEP.to, STEEP.from);
      rig.pitch = MathUtils.damp(rig.pitch, MathUtils.lerp(STOP_VIEW.pitch, STEEP.pitch, close), 3, dt);
    }
    if (!rig.locked) {
      clampFocus(rig);
      rig.distance = clampDistance(rig, rig.distance);
    }
    let yaw = rig.yaw;
    if (phase !== "map") {
      yaw = INTRO_VIEW.yaw + Math.sin(clock.elapsedTime * 0.07) * 0.14;
      rig.yaw = yaw;
    }
    if (selected && !rig.locked && !rig.handled && !window.matchMedia(MOTION_REDUCED).matches) {
      rig.yaw += STOP_ORBIT * dt;
    }
    let relief = 1;
    if (selected) {
      relief = STOP_RELIEF;
    }
    mapRelief.value = MathUtils.damp(mapRelief.value, relief, 3, dt);
    sway.current.x = MathUtils.damp(sway.current.x, pointer.x, 2.5, dt);
    sway.current.y = MathUtils.damp(sway.current.y, pointer.y, 2.5, dt);
    yaw += sway.current.x * 0.035;
    const pitch = rig.pitch - sway.current.y * 0.02;
    const flat = Math.cos(pitch) * rig.distance;
    position.current.set(
      rig.focus.x + Math.sin(yaw) * flat,
      rig.focus.y + Math.sin(pitch) * rig.distance,
      rig.focus.z + Math.cos(yaw) * flat,
    );
    if (selected && !rig.locked) {
      const ground = heightAt(position.current.x, position.current.z) * mapRelief.value;
      position.current.y = Math.max(position.current.y, ground + CLEARANCE);
    }
    camera.position.copy(position.current);
    camera.lookAt(look.current.copy(rig.focus));
    let shiftX = 0;
    let shiftY = 0;
    if (selected && beside) {
      shiftX = PANEL_SHIFT;
    } else if (selected && narrow) {
      shiftY = BRIEF_SHIFT;
    } else if (selected) {
      shiftY = PANEL_SHIFT;
    } else if (touring && !beside) {
      shiftY = TOUR_SHIFT;
    } else if (phase !== "map") {
      shiftY = INTRO_SHIFT;
    }
    shift.current.x = MathUtils.damp(shift.current.x, shiftX, 3, dt);
    shift.current.y = MathUtils.damp(shift.current.y, shiftY, 3, dt);
    if (camera instanceof PerspectiveCamera) {
      camera.setViewOffset(size.width, size.height, shift.current.x * size.width, shift.current.y * size.height, size.width, size.height);
    }
  });

  return null;
}
