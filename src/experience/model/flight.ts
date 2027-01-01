import { MathUtils, Vector3, type CatmullRomCurve3 } from "three";
import { RELIEF, type Mountain } from "./mountain";

/** Lato del plastico in unità della scena. */
export const SLAB = 10;
/** Parte dello scorrimento dedicata alla veduta d'insieme, prima e dopo il volo. */
export const OPENING = 0.14;
export const CLOSING = 0.9;
const TRAIL = 1.7;
const HEIGHT = 0.86;
const CLEARANCE = 0.4;

/** Unità della scena per metro di quota, esagerazione compresa. */
export function verticalScale({ model }: Mountain): number {
  return (SLAB / model.extent) * RELIEF;
}

/** Quota zero della scena: a metà del rilievo, così il plastico ruota attorno al suo centro. */
export function restLevel({ model }: Mountain): number {
  return model.min + (model.max - model.min) * 0.42;
}

export function sceneHeight(mountain: Mountain, elevation: number): number {
  return (elevation - restLevel(mountain)) * verticalScale(mountain);
}

/** Punto della pista (0-1) per una posizione dello scorrimento (0-1). */
export function runAt(progress: number): number {
  return MathUtils.clamp((progress - OPENING) / (CLOSING - OPENING), 0, 1);
}

/** Peso del volo rispetto alla veduta d'insieme. */
export function flightWeight(progress: number): number {
  return MathUtils.smoothstep(progress, 0.03, OPENING + 0.03) * (1 - MathUtils.smoothstep(progress, CLOSING, 1));
}

export interface Pose {
  position: Vector3;
  target: Vector3;
}

const ahead = new Vector3();
const behind = new Vector3();
const heading = new Vector3();

/** Camera alle spalle dello sciatore: la direzione è mediata su un tratto lungo per non oscillare a ogni curva. */
export function flightPose(mountain: Mountain, run: CatmullRomCurve3, at: number, out: Pose) {
  run.getPointAt(Math.min(1, at + 0.16), ahead);
  run.getPointAt(Math.max(0, at - 0.12), behind);
  heading.copy(ahead).sub(behind).setY(0).normalize();
  run.getPointAt(at, out.position);
  out.target.copy(out.position).addScaledVector(heading, 0.7);
  out.position.addScaledVector(heading, -TRAIL);
  out.position.y += HEIGHT;
  const u = MathUtils.clamp(out.position.x / SLAB + 0.5, 0, 1);
  const v = MathUtils.clamp(out.position.z / SLAB + 0.5, 0, 1);
  out.position.y = Math.max(out.position.y, sceneHeight(mountain, mountain.elevationAt(u, v)) + CLEARANCE);
}
