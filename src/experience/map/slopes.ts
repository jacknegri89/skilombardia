import { BufferAttribute, Color, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial, Sphere, Vector2, type BufferGeometry, type IUniform } from "three";
import { SURFACE } from "./glsl";
import { SLOPE_KINDS } from "./slopeKinds";
import { toWorld, WORLD_DEPTH, WORLD_WIDTH } from "./region";
import { DETAIL_SEGMENTS, TILE_DEPTH, TILE_WIDTH } from "./terrainGrid";

export interface SlopeLine {
  kind: number;
  /** Punti x, z in unità mondo. */
  points: [number, number][];
}

interface SlopeFile {
  units: number;
  lines: number[][];
}

export function unpackSlopes({ units, lines }: SlopeFile): SlopeLine[] {
  return lines.map(([kind = 0, ...steps]) => {
    const points: [number, number][] = [];
    let lat = 0;
    let lon = 0;
    for (let i = 0; i + 1 < steps.length; i += 2) {
      lat += steps[i]!;
      lon += steps[i + 1]!;
      points.push(toWorld([lat / units, lon / units]));
    }
    return { kind, points };
  });
}

let slopes: Promise<SlopeLine[]> | null = null;

async function fetchSlopes(): Promise<SlopeLine[]> {
  const response = await fetch("/mappa/piste.json");
  if (!response.ok) {
    throw new Error(`Piste non disponibili (HTTP ${response.status})`);
  }
  return unpackSlopes((await response.json()) as SlopeFile);
}

export function loadSlopes(): Promise<SlopeLine[]> {
  if (!slopes) {
    slopes = fetchSlopes();
    slopes.catch(() => {
      slopes = null;
    });
  }
  return slopes;
}

interface Piece {
  kind: number;
  from: [number, number];
  to: [number, number];
}

/** Spezza le linee in tratti corti, così seguono il terreno, e tiene quelli con il centro nell'area. */
export function cutPieces(lines: SlopeLine[], step: number, isInside: (x: number, z: number) => boolean): Piece[] {
  const pieces: Piece[] = [];
  for (const { kind, points } of lines) {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
      const at = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t];
      for (let k = 0; k < count; k++) {
        const [x, z] = at((k + 0.5) / count);
        if (isInside(x, z)) {
          pieces.push({ kind, from: at(k / count), to: at((k + 1) / count) });
        }
      }
    }
  }
  return pieces;
}

/** Quota del punto e, nei riquadri ravvicinati, quota di base da cui il rilievo cresce. */
type HeightAt = (x: number, z: number) => [height: number, base: number];

const CORNERS = new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3);
const CORNER_ORDER = new BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);

function ribbon(pieces: Piece[], heightAt: HeightAt, bounds: Sphere): InstancedBufferGeometry {
  const from = new Float32Array(pieces.length * 3);
  const to = new Float32Array(pieces.length * 3);
  const bases = new Float32Array(pieces.length * 2);
  const kinds = new Float32Array(pieces.length);
  pieces.forEach((piece, i) => {
    const [fromY, fromBase] = heightAt(...piece.from);
    const [toY, toBase] = heightAt(...piece.to);
    from.set([piece.from[0], fromY, piece.from[1]], i * 3);
    to.set([piece.to[0], toY, piece.to[1]], i * 3);
    bases.set([fromBase, toBase], i * 2);
    kinds[i] = piece.kind;
  });
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", CORNERS);
  geometry.setIndex(CORNER_ORDER);
  geometry.setAttribute("aFrom", new InstancedBufferAttribute(from, 3));
  geometry.setAttribute("aTo", new InstancedBufferAttribute(to, 3));
  geometry.setAttribute("aBases", new InstancedBufferAttribute(bases, 2));
  geometry.setAttribute("aKind", new InstancedBufferAttribute(kinds, 1));
  geometry.instanceCount = pieces.length;
  geometry.boundingSphere = bounds;
  return geometry;
}

/** Piste di un riquadro ravvicinato, appoggiate alla sua stessa superficie. Null se non ne ha. */
export function tileSlopes(lines: SlopeLine[], col: number, row: number, surface: BufferGeometry): InstancedBufferGeometry | null {
  const side = DETAIL_SEGMENTS + 1;
  const left = col * TILE_WIDTH - WORLD_WIDTH / 2;
  const top = row * TILE_DEPTH - WORLD_DEPTH / 2;
  const pieces = cutPieces(lines, TILE_WIDTH / DETAIL_SEGMENTS / 2, (x, z) => x >= left && x < left + TILE_WIDTH && z >= top && z < top + TILE_DEPTH);
  if (pieces.length === 0) {
    return null;
  }
  const positions = surface.getAttribute("position");
  const bases = surface.getAttribute("aBase");
  const heightAt: HeightAt = (x, z) => {
    const u = Math.min(Math.max((x - left) / TILE_WIDTH, 0), 1) * DETAIL_SEGMENTS;
    const v = Math.min(Math.max((z - top) / TILE_DEPTH, 0), 1) * DETAIL_SEGMENTS;
    const x0 = Math.min(Math.floor(u), DETAIL_SEGMENTS - 1);
    const y0 = Math.min(Math.floor(v), DETAIL_SEGMENTS - 1);
    const blend = (read: (i: number) => number) => {
      const i = y0 * side + x0;
      const upper = read(i) + (read(i + 1) - read(i)) * (u - x0);
      const lower = read(i + side) + (read(i + side + 1) - read(i + side)) * (u - x0);
      return upper + (lower - upper) * (v - y0);
    };
    return [blend((i) => positions.getY(i)), blend((i) => bases.getX(i))];
  };
  return ribbon(pieces, heightAt, surface.boundingSphere!.clone());
}

/** Piste sul modello del comprensorio scelto: quadrato di lato `width` attorno a x, z. */
export function patchSlopes(lines: SlopeLine[], centre: { x: number; z: number; width: number }, heightAt: (u: number, v: number) => number): InstancedBufferGeometry | null {
  const { x: cx, z: cz, width } = centre;
  const half = width * PATCH_REACH;
  const pieces = cutPieces(lines, width / 200, (x, z) => Math.max(Math.abs(x - cx), Math.abs(z - cz)) < half);
  if (pieces.length === 0) {
    return null;
  }
  return ribbon(pieces, (x, z) => [heightAt((x - cx) / width + 0.5, (z - cz) / width + 0.5), 0], new Sphere());
}

/** Metà lato, in quota del lato: fin qui le piste stanno sul modello, oltre sulla mappa. */
const PATCH_REACH = 0.46;

/** Uguali per tutte le linee: li aggiorna SlopeWatch. */
export const slopeStyle = { uScreen: { value: new Vector2(1, 1) }, uWidth: { value: 2 }, uEdge: { value: 1 }, uOpacity: { value: 0 } };

const colors = (key: "color" | "casing") => ({ value: SLOPE_KINDS.map((kind) => new Color(kind[key])) });
const VERTEX = /* glsl */ `
${SURFACE}
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec2 aBases;
attribute float aKind;
uniform vec2 uScreen;
uniform float uWidth;
uniform float uEdge;
uniform float uCasing;
uniform vec3 uColors[${SLOPE_KINDS.length}];
varying vec3 vColor;
varying vec2 vPixel;
varying float vLength;
varying float vRadius;
varying float vShow;
vec4 place(vec3 point, float base) {
  vec3 world = settle(point, base);
  // Verso la camera, lungo lo sguardo: sullo schermo non si sposta, ma le creste vicine non la mangiano.
  world += normalize(cameraPosition - world) * 0.07;
  return projectionMatrix * viewMatrix * vec4(world, 1.0);
}
void main() {
  vec4 a = place(aFrom, aBases.x);
  vec4 b = place(aTo, aBases.y);
  vec2 middle = (aFrom.xz + aTo.xz) * 0.5;
  vShow = 1.0 - awayAt(middle);
  #ifdef DETAIL
  vec2 toHole = abs(middle - uHole.xy);
  if (max(toHole.x, toHole.y) < uHole.z * ${(PATCH_REACH * 2).toFixed(2)}) vShow *= 1.0 - uHole.w;
  #endif
  vColor = uColors[int(aKind + 0.5)];
  if (min(a.w, b.w) < 0.2 || vShow < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 halfScreen = uScreen * 0.5;
  vec2 along = (b.xy / b.w - a.xy / a.w) * halfScreen;
  vLength = length(along);
  along = normalize(along + vec2(0.0001, 0.0));
  vRadius = uWidth * 0.5 + uCasing * uEdge;
  float end = position.x * 2.0 - 1.0;
  vec4 point = mix(a, b, position.x);
  vec2 offset = along * end * vRadius + vec2(-along.y, along.x) * position.y * vRadius;
  point.xy += offset / halfScreen * point.w;
  vPixel = vec2(position.x * vLength + end * vRadius, position.y * vRadius);
  gl_Position = point;
}
`;

const FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform float uFade;
uniform float uDay;
varying vec3 vColor;
varying vec2 vPixel;
varying float vLength;
varying float vRadius;
varying float vShow;
void main() {
  float reach = length(vec2(vPixel.x - clamp(vPixel.x, 0.0, vLength), vPixel.y));
  float alpha = (1.0 - smoothstep(vRadius - 0.9, vRadius, reach)) * uOpacity * uFade * vShow;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor * mix(0.6, 0.92, uDay), alpha);
  #include <colorspace_fragment>
}
`;

/** Prima tutti i bordi e poi tutte le linee: altrimenti agli incroci un bordo coprirebbe la pista vicina. */
export function slopeMaterials(uniforms: Record<string, IUniform>, on: "DETAIL" | "PATCH"): [casing: ShaderMaterial, core: ShaderMaterial] {
  const create = (own: Record<string, IUniform>) =>
    new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { [on]: "" }, transparent: true, depthWrite: false, uniforms: { ...uniforms, ...slopeStyle, ...own } });
  return [create({ uColors: colors("casing"), uCasing: { value: 1 } }), create({ uColors: colors("color"), uCasing: { value: 0 } })];
}
