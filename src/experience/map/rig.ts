import { MathUtils, Vector3 } from "three";
import { resorts } from "@/data/resorts";
import { toWorld } from "./region";

/** Stato mutabile della camera: GSAP e i gesti lo scrivono, useFrame lo legge. */
export interface Rig {
  focus: Vector3;
  distance: number;
  pitch: number;
  yaw: number;
  velocity: { x: number; z: number };
  dragging: boolean;
  /** Vero mentre una tween guida la camera: i gesti restano sospesi. */
  locked: boolean;
  /** Centro del comprensorio aperto: lo sguardo gli resta attorno. Null sulla mappa libera. */
  anchor: { x: number; z: number } | null;
  /** Vero da quando qualcuno muove o ingrandisce il comprensorio: da lì non gira più da solo. */
  handled: boolean;
}

export const FOV = 30;
export const DISTANCE = { min: 11, max: 96 };
/** Dentro un comprensorio aperto ci sono foto a 10 metri, case e impianti: ci si può avvicinare di più. */
const RESORT_DISTANCE = { min: 2.7, max: 14 };
/** Quanto ci si sposta dal centro di un comprensorio: oltre finisce la foto dettagliata. */
const RESORT_REACH = 2;

export function clampDistance(rig: Rig, distance: number): number {
  let limits = DISTANCE;
  if (rig.anchor) {
    limits = RESORT_DISTANCE;
  }
  return MathUtils.clamp(distance, limits.min, limits.max);
}

/** Quota e inclinazione dello sguardo quando la mappa è libera. */
export const MAP_HEIGHT = 1;
export const MAP_PITCH = 0.92;

const [introX, introZ] = toWorld([46.335, 9.93]);
const [mapX, mapZ] = toWorld([46.24, 9.9]);

export const INTRO_VIEW = { x: introX, y: 2.2, z: introZ, distance: 30, pitch: 0.24, yaw: -0.32 };

/** In verticale serve più distanza per vedere la stessa larghezza di Alpi. */
export function mapView(aspect: number) {
  const distance = MathUtils.clamp(94 / Math.min(Math.max(aspect, 0.9), 1.4), 60, DISTANCE.max);
  return { x: mapX, y: MAP_HEIGHT, z: mapZ, distance, pitch: MAP_PITCH, yaw: 0 };
}

export function createRig(): Rig {
  return {
    focus: new Vector3(INTRO_VIEW.x, INTRO_VIEW.y, INTRO_VIEW.z),
    distance: INTRO_VIEW.distance,
    pitch: INTRO_VIEW.pitch,
    yaw: INTRO_VIEW.yaw,
    velocity: { x: 0, z: 0 },
    dragging: false,
    locked: true,
    anchor: null,
    handled: false,
  };
}

const FOCUS_MARGIN = 2;
const places = resorts.map((resort) => toWorld(resort.base));
const FOCUS_LIMITS = {
  minX: Math.min(...places.map(([x]) => x)) - FOCUS_MARGIN,
  maxX: Math.max(...places.map(([x]) => x)) + FOCUS_MARGIN,
  minZ: Math.min(...places.map(([, z]) => z)) - FOCUS_MARGIN,
  maxZ: Math.max(...places.map(([, z]) => z)) + FOCUS_MARGIN,
};

/** Da vicino si arriva fino all'Oltrepò; da lontano ci si ferma prima, o lo schermo resterebbe vuoto. */
function southLimit(distance: number): number {
  return MathUtils.mapLinear(MathUtils.clamp(distance, 22, 60), 22, 60, FOCUS_LIMITS.maxZ, mapZ + 12);
}

/** Lo sguardo resta entro l'area occupata dai comprensori. */
export function clampFocus(rig: Rig) {
  if (rig.anchor) {
    const { x, z } = rig.anchor;
    rig.focus.x = MathUtils.clamp(rig.focus.x, x - RESORT_REACH, x + RESORT_REACH);
    rig.focus.z = MathUtils.clamp(rig.focus.z, z - RESORT_REACH, z + RESORT_REACH);
    return;
  }
  rig.focus.x = MathUtils.clamp(rig.focus.x, FOCUS_LIMITS.minX, FOCUS_LIMITS.maxX);
  rig.focus.z = MathUtils.clamp(rig.focus.z, FOCUS_LIMITS.minZ, southLimit(rig.distance));
}
