import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3, type DataTexture } from "three";
import type { ResortModel } from "@/data/types";
import { loadHeightfield, type Heightfield } from "@/experience/shared/heightfield";
import { buildNormalMap } from "@/experience/shared/normalMap";

/** Il file contiene decimetri: gli scalini di un metro si vedrebbero sulle piste. */
const UNITS_PER_METER = 10;

export interface Mountain {
  model: ResortModel;
  field: Heightfield;
  normals: DataTexture;
  /** Quota in metri; u e v vanno da 0 a 1, v verso sud. */
  elevationAt: (u: number, v: number) => number;
}

const cache = new Map<string, Promise<Mountain>>();

export function loadMountain(model: ResortModel): Promise<Mountain> {
  const cached = cache.get(model.file);
  if (cached) {
    return cached;
  }
  const request = loadHeightfield(model.file, model.size, model.size).then((field) => ({
    model,
    field,
    // Pendenze esagerate come nel modello, così luce e geometria coincidono.
    normals: buildNormalMap(field, (RELIEF * (model.size - 1)) / (model.extent * UNITS_PER_METER)),
    elevationAt: (u: number, v: number) => field.sample(u, v) / UNITS_PER_METER,
  }));
  cache.set(model.file, request);
  request.catch(() => cache.delete(model.file));
  return request;
}

/** Esagerazione verticale: abbastanza da leggere i versanti, non da deformarli. */
export const RELIEF = 1.35;

/** Quota finale di un vertice, dato il punto in uv e la quota del modello in metri. */
export type Reshape = (u: number, v: number, elevation: number) => number;

/** Superficie in x e z da -0.5 a 0.5; y resta in metri e si scala dal gruppo. */
export function buildSurface({ model, elevationAt }: Mountain, segments: number, reshape?: Reshape): BufferGeometry {
  const side = segments + 1;
  const positions = new Float32Array(side * side * 3);
  const uvs = new Float32Array(side * side * 2);
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const i = row * side + col;
      const u = col / segments;
      const v = row / segments;
      let elevation = elevationAt(u, v);
      if (reshape) {
        elevation = reshape(u, v, elevation);
      }
      positions.set([u - 0.5, elevation, v - 0.5], i * 3);
      uvs.set([u, v], i * 2);
    }
  }
  const indices = new Uint32Array(segments * segments * 6);
  let cursor = 0;
  for (let row = 0; row < segments; row++) {
    for (let col = 0; col < segments; col++) {
      const a = row * side + col;
      const c = a + side;
      indices.set([a, c, a + 1, a + 1, c, c + 1], cursor);
      cursor += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.userData.extent = model.extent;
  geometry.computeBoundingSphere();
  return geometry;
}

function squareRing(segments: number): [number, number][] {
  const sides: ((t: number) => [number, number])[] = [(t) => [t, 1], (t) => [1, 1 - t], (t) => [1 - t, 0], (t) => [0, t]];
  const ring = sides.flatMap((side) => Array.from({ length: segments }, (_, i) => side(i / segments)));
  return [...ring, ring[0]!];
}

function circleRing(segments: number, radius: number): [number, number][] {
  return Array.from({ length: segments * 4 + 1 }, (_, i) => {
    const angle = (i / (segments * 4)) * Math.PI * -2;
    return [0.5 + Math.cos(angle) * radius, 0.5 + Math.sin(angle) * radius];
  });
}

/** Fianchi del plastico: scendono fino a `floor` metri lungo il quadrato o, con `round`, lungo un cerchio. */
export function buildSkirt({ elevationAt }: Mountain, segments: number, floor: number, round = 0): BufferGeometry {
  let ring = squareRing(segments);
  if (round > 0) {
    ring = circleRing(segments, round);
  }
  const positions: number[] = [];
  const depths: number[] = [];
  const indices: number[] = [];
  ring.forEach(([u, v], i) => {
    const top = elevationAt(u, v);
    positions.push(u - 0.5, top, v - 0.5, u - 0.5, floor, v - 0.5);
    depths.push(0, top - floor);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aDepth", new BufferAttribute(new Float32Array(depths), 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Linea della discesa nelle stesse coordinate della superficie, sollevata di `lift` metri. */
export function buildRun({ model, elevationAt }: Mountain, lift: number, samples = 160, toHeight: Reshape = (_u, _v, elevation) => elevation): CatmullRomCurve3 {
  const flat = new CatmullRomCurve3(model.path.map(([u, v]) => new Vector3(u, 0, v)), false, "centripetal").getSpacedPoints(samples);
  return new CatmullRomCurve3(
    flat.map(({ x: u, z: v }) => new Vector3(u - 0.5, toHeight(u, v, elevationAt(u, v)) + lift, v - 0.5)),
    false,
    "centripetal",
  );
}
