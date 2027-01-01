import type { RefObject } from "react";
import {
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export interface VehicleProps {
  /** Intensità dei movimenti: 0 fermo, 1 andatura normale, negativo in retromarcia. */
  moving: number;
  /** Alternativa a `moving` che non provoca nuovi render: letta a ogni frame. */
  motion?: RefObject<number>;
}

export type Triple = readonly [x: number, y: number, z: number];

/** Smalti condivisi da tutti i veicoli: colori piatti, poca lucentezza metallica. */
export const enamel = {
  red: new MeshStandardMaterial({ color: "#e8412c", roughness: 0.62 }),
  cream: new MeshStandardMaterial({ color: "#f4efe2", roughness: 0.6 }),
  gold: new MeshStandardMaterial({ color: "#f3b33d", roughness: 0.6 }),
  lake: new MeshStandardMaterial({ color: "#2a7391", roughness: 0.55 }),
  ink: new MeshStandardMaterial({ color: "#152c35", roughness: 0.7 }),
  glass: new MeshStandardMaterial({ color: "#1d4b5c", roughness: 0.12, metalness: 0.25 }),
  skin: new MeshStandardMaterial({ color: "#e6b08c", roughness: 0.75 }),
  beacon: new MeshStandardMaterial({ color: "#f3b33d", emissive: "#f39a1d", emissiveIntensity: 0.9, roughness: 0.3 }),
  lamp: new MeshStandardMaterial({ color: "#fff6dc", emissive: "#ffe9b0", emissiveIntensity: 0.8, roughness: 0.3 }),
};

/** Rimanda la creazione al primo uso, così il modulo resta leggero lato server. */
export function lazy<T>(create: () => T): () => T {
  let value: T | undefined;
  return () => {
    value ??= create();
    return value;
  };
}

/** Unisce più pezzi dello stesso materiale in una sola draw call. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    let geometry = part;
    if (part.index) {
      geometry = part.toNonIndexed();
    }
    geometry.deleteAttribute("uv");
    return geometry;
  });
  const merged = mergeGeometries(plain);
  for (const geometry of [...parts, ...plain]) {
    geometry.dispose();
  }
  return merged;
}

export function place(geometry: BufferGeometry, position: Triple, rotation: Triple = [0, 0, 0]): BufferGeometry {
  const quaternion = new Quaternion().setFromEuler(new Euler(...rotation));
  return geometry.applyMatrix4(new Matrix4().compose(new Vector3(...position), quaternion, new Vector3(1, 1, 1)));
}

export function box(size: Triple, position: Triple, radius = 0.02, rotation?: Triple): BufferGeometry {
  return place(new RoundedBoxGeometry(size[0], size[1], size[2], 1, radius), position, rotation);
}

/** Capsula tesa fra due punti: gambe, braccia, tubi. */
export function limb(from: Triple, to: Triple, radius: number, sides = 8): BufferGeometry {
  const start = new Vector3(...from);
  const axis = new Vector3(...to).sub(start);
  const length = axis.length();
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.clone().normalize());
  const middle = start.addScaledVector(axis, 0.5);
  return new CapsuleGeometry(radius, length, 3, sides).applyMatrix4(
    new Matrix4().compose(middle, quaternion, new Vector3(1, 1, 1)),
  );
}

/** Cilindro con asse lungo x: ruote, rulli, assali. */
export function roller(radius: number, width: number, position: Triple, sides = 14): BufferGeometry {
  return place(new CylinderGeometry(radius, radius, width, sides), position, [0, 0, Math.PI / 2]);
}

/** Estrude lungo x un profilo laterale disegnato come [z, y]. */
export function sideProfile(points: readonly (readonly [z: number, y: number])[], width: number, bevel: number, x = 0): BufferGeometry {
  const shape = new Shape();
  points.forEach(([z, y], index) => {
    if (index === 0) {
      shape.moveTo(z, y);
      return;
    }
    shape.lineTo(z, y);
  });
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -(width - bevel * 2) / 2);
  // Il piano di disegno (z, y) diventa il fianco del veicolo.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(x, 0, 0);
  return geometry;
}

/** Punti di un ovale da cingolo, in senso orario, con il lato lungo sull'asse z. */
export function trackPoint(progress: number, half: number, radius: number, out: { z: number; y: number; angle: number }): void {
  const straight = half * 2;
  const arc = Math.PI * radius;
  const total = (straight + arc) * 2;
  let distance = (progress - Math.floor(progress)) * total;
  if (distance < straight) {
    out.z = half - distance;
    out.y = 0;
    out.angle = 0;
    return;
  }
  distance -= straight;
  if (distance < arc) {
    const turn = distance / radius;
    out.z = -half - Math.sin(turn) * radius;
    out.y = radius - Math.cos(turn) * radius;
    out.angle = turn;
    return;
  }
  distance -= arc;
  if (distance < straight) {
    out.z = -half + distance;
    out.y = radius * 2;
    out.angle = Math.PI;
    return;
  }
  const turn = (distance - straight) / radius;
  out.z = half + Math.sin(turn) * radius;
  out.y = radius + Math.cos(turn) * radius;
  out.angle = Math.PI + turn;
}

export function readMotion(moving: number, motion: RefObject<number> | undefined): number {
  if (motion) {
    return motion.current * moving;
  }
  return moving;
}
