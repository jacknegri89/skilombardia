import { BoxGeometry, BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Object3D, ShaderMaterial, Vector3 } from "three";
import type { Inks, Look } from "./mountainMaterial";
import type { Setting } from "./houses";

export interface LiftPoint {
  u: number;
  v: number;
  pylon: boolean;
}

export interface LiftLine {
  /** Indice in KINDS, come in scripts/build-villages.mjs. */
  kind: number;
  points: LiftPoint[];
}

interface Kind {
  /** Metri: altezza della fune, distanza dei due rami dal centro, passo dei veicoli. Passo 0: due cabine che vanno e vengono. */
  height: number;
  gauge: number;
  spacing: number;
  /** Ingombro del veicolo in metri: lungo la fune, in altezza, di traverso. */
  body: [number, number, number];
  color: string;
}

const KINDS: Kind[] = [
  { height: 26, gauge: 5, spacing: 0, body: [6, 3.2, 3], color: "#d8402a" },
  { height: 15, gauge: 3, spacing: 110, body: [2.4, 2.4, 2.2], color: "#d8402a" },
  { height: 11, gauge: 2.8, spacing: 70, body: [0.9, 1.2, 3.4], color: "#20272c" },
  { height: 8, gauge: 1.3, spacing: 60, body: [0.3, 0.4, 1], color: "#20272c" },
];
/** Dove OpenStreetMap non segna i piloni se ne mette uno ogni tanti metri. Le funivie vere ne hanno pochi o nessuno. */
const GUESSED_SPAN = 140;
/** Freccia della fune al centro di una campata, in quota della sua lunghezza. */
const SAG = 0.028;
const SAMPLE_M = 22;
/** Secondi perché un veicolo arrivi dov'era il successivo: una settantina di metri a 3,5 metri al secondo. */
const TURN_S = 20;
/** Metri al secondo delle funivie. */
const SHUTTLE_SPEED = 9;

interface Support {
  u: number;
  v: number;
  /** Metri dalla partenza. */
  at: number;
  end: boolean;
}

/** Stazioni e piloni in ordine; quelli mancanti si aggiungono a passo regolare. */
export function supportsOf({ kind, points }: LiftLine, extent: number): Support[] {
  const guess = kind > 0 && !points.some(({ pylon }) => pylon);
  const supports: Support[] = [];
  let at = 0;
  points.forEach(({ u, v }, i) => {
    const before = points[i - 1];
    if (before) {
      const length = Math.hypot(u - before.u, v - before.v) * extent;
      let count = 1;
      if (guess) {
        count = Math.max(1, Math.round(length / GUESSED_SPAN));
      }
      for (let k = 1; k < count; k++) {
        const t = k / count;
        supports.push({ u: before.u + (u - before.u) * t, v: before.v + (v - before.v) * t, at: at + length * t, end: false });
      }
      at += length;
    }
    supports.push({ u, v, at, end: i === 0 || i === points.length - 1 });
  });
  return supports;
}

/** Punto della fune a `metres` dalla partenza, sul ramo di destra (1) o di sinistra (-1), in unità della scena. */
type Cable = (metres: number, side: number, out: Vector3) => Vector3;

function buildCable(supports: Support[], { height, gauge }: Kind, { width, extent, rise, groundAt }: Setting, swell: number): Cable {
  const tops = supports.map(({ u, v, end }) => {
    let tall = height;
    if (end) {
      tall = height * 0.55;
    }
    return groundAt(u, v) + tall * rise * swell;
  });
  const perMeter = width / extent;
  return (metres, side, out) => {
    let i = 1;
    while (i < supports.length - 1 && supports[i]!.at < metres) {
      i += 1;
    }
    const a = supports[i - 1]!;
    const b = supports[i]!;
    const span = Math.max(b.at - a.at, 0.01);
    const t = Math.min(1, Math.max(0, (metres - a.at) / span));
    const u = a.u + (b.u - a.u) * t;
    const v = a.v + (b.v - a.v) * t;
    const hang = tops[i - 1]! + (tops[i]! - tops[i - 1]!) * t - 4 * t * (1 - t) * span * SAG * rise;
    // I dossi fra due sostegni lontani non devono bucare la fune.
    const y = Math.max(hang, groundAt(u, v) + height * 0.45 * rise * swell);
    const length = Math.hypot(b.u - a.u, b.v - a.v) || 1;
    const offset = side * gauge * swell * perMeter;
    return out.set((u - 0.5) * width - ((b.v - a.v) / length) * offset, y, (v - 0.5) * width + ((b.u - a.u) / length) * offset);
  };
}

const CARRIER_VERTEX = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aMid;
attribute vec3 aTo;
attribute vec3 aBody;
attribute vec3 aTint;
uniform float uTravel;
uniform vec3 uUnit;
varying vec3 vTint;
varying vec3 vWorld;
varying float vPane;
void main() {
  // Ogni veicolo percorre solo il tratto fino al successivo e ricomincia: insieme sembrano un giro continuo.
  float t = fract(uTravel);
  vec3 bend = aMid * 2.0 - (aFrom + aTo) * 0.5;
  vec3 at = mix(mix(aFrom, bend, t), mix(bend, aTo, t), t);
  vec2 ahead = normalize(aTo.xz - aFrom.xz + vec2(0.000001, 0.0));
  // La y del cubo va da 0, la fune, a -1, il fondo: il primo terzo è il gancio, sottile.
  float hanger = step(-0.34, position.y);
  vec3 body = aBody * mix(vec3(1.0), vec3(0.12, 1.0, 0.07), hanger);
  float drop = mix(-aBody.y * 0.6 + (position.y + 0.34) / 0.66 * aBody.y, position.y / 0.34 * aBody.y * 0.6, hanger);
  vec3 local = vec3(position.x * body.x, drop, position.z * body.z) * uUnit;
  vec3 point = at + vec3(ahead.x * local.x - ahead.y * local.z, local.y, ahead.y * local.x + ahead.x * local.z);
  vTint = aTint;
  vPane = (1.0 - hanger) * step(2.0, aBody.y) * (position.y + 0.34) / -0.66;
  vec4 world = modelMatrix * vec4(point, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const CARRIER_FRAGMENT = /* glsl */ `
uniform float uDay;
uniform float uFade;
varying vec3 vTint;
varying vec3 vWorld;
varying float vPane;
void main() {
  if (uFade < 0.5) discard;
  vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float lit = smoothstep(-0.3, 0.95, dot(normal, normalize(vec3(0.42, 0.55, 0.66))));
  float glass = step(0.18, vPane) * step(vPane, 0.58) * step(abs(normal.y), 0.6);
  vec3 tone = mix(vTint, vec3(0.09, 0.14, 0.18), glass) * mix(0.55, 1.2, lit) * mix(0.35, 1.0, uDay);
  tone += vec3(1.0, 0.7, 0.35) * glass * (1.0 - uDay) * 0.8;
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
}
`;

/** Cubo con tre sezioni in altezza: gancio sopra, cabina o seggiola sotto. */
function buildCarrier(): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [top, bottom] of [[0, -0.33], [-0.34, -1]] as const) {
    const box = new BoxGeometry(1, 1, 1);
    const source = box.getAttribute("position");
    const start = positions.length / 3;
    for (let i = 0; i < source.count; i++) {
      let y: number = bottom;
      if (source.getY(i) > 0) {
        y = top;
      }
      positions.push(source.getX(i), y, source.getZ(i));
    }
    indices.push(...Array.from(box.getIndex()!.array, (index) => index + start));
    box.dispose();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  return geometry;
}

/** Palo e traversa in un solo solido: x di traverso alla fune, y da 0 a 1. */
function buildPylon(): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const parts: [size: [number, number, number], y: number][] = [[[0.16, 1.3, 0.16], 0.35], [[1, 0.07, 0.14], 0.98]];
  for (const [size, y] of parts) {
    const box = new BoxGeometry(...size).translate(0, y, 0);
    const start = positions.length / 3;
    positions.push(...box.getAttribute("position").array);
    indices.push(...Array.from(box.getIndex()!.array, (index) => index + start));
    box.dispose();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  return geometry;
}

interface Shuttle {
  cable: Cable;
  side: number;
  length: number;
  slot: number;
}

/** Piloni, funi e veicoli di tutti gli impianti in tre disegni. */
export function buildLifts(lines: LiftLine[], setting: Setting, swell: number, look: Look, inks: Inks) {
  const { width, extent, rise, groundAt } = setting;
  const perMeter = (width / extent) * swell;
  const wires: number[] = [];
  const pylons: { x: number; y: number; z: number; turn: number; kind: Kind }[] = [];
  const carriers: { from: Vector3; mid: Vector3; to: Vector3; kind: Kind }[] = [];
  const shuttles: Shuttle[] = [];

  for (const line of lines) {
    const kind = KINDS[line.kind] ?? KINDS[2]!;
    const supports = supportsOf(line, extent);
    const length = supports.at(-1)!.at;
    if (length < 40) {
      continue;
    }
    const cable = buildCable(supports, kind, setting, swell);
    const steps = Math.ceil(length / SAMPLE_M);
    for (const side of [-1, 1]) {
      const from = cable(0, side, new Vector3());
      for (let i = 1; i <= steps; i++) {
        const to = cable((length * i) / steps, side, new Vector3());
        wires.push(...from.toArray(), ...to.toArray());
        from.copy(to);
      }
      if (kind.spacing === 0) {
        shuttles.push({ cable, side, length, slot: carriers.length });
        carriers.push({ from: new Vector3(), mid: new Vector3(), to: new Vector3(), kind });
        continue;
      }
      const count = Math.max(1, Math.round(length / kind.spacing));
      for (let i = 0; i < count; i++) {
        // Un ramo sale e l'altro scende.
        const along = (k: number) => {
          const metres = (length * k) / count;
          if (side < 0) {
            return length - metres;
          }
          return metres;
        };
        carriers.push({ from: cable(along(i), side, new Vector3()), mid: cable(along(i + 0.5), side, new Vector3()), to: cable(along(i + 1), side, new Vector3()), kind });
      }
    }
    supports.forEach(({ u, v, end }, i) => {
      const a = supports[Math.max(0, i - 1)]!;
      const b = supports[Math.min(supports.length - 1, i + 1)]!;
      let tall = kind.height;
      if (end) {
        tall *= 0.55;
      }
      pylons.push({ x: (u - 0.5) * width, y: groundAt(u, v), z: (v - 0.5) * width, turn: Math.atan2(b.u - a.u, b.v - a.v), kind: { ...kind, height: tall } });
    });
  }

  let steel = "#4b555c";
  let wire = "#1c2428";
  if (look !== "satellite") {
    steel = inks.ink;
    wire = inks.ink;
  }
  if (look === "notte") {
    steel = inks.paper;
    wire = inks.paper;
  }
  const poles = new InstancedMesh(buildPylon(), new MeshBasicMaterial({ color: steel, transparent: true }), pylons.length);
  const dummy = new Object3D();
  pylons.forEach(({ x, y, z, turn, kind }, i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.y = turn;
    dummy.scale.set(kind.gauge * 2.2 * perMeter, kind.height * rise * swell, kind.gauge * 2.2 * perMeter);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
  });
  poles.frustumCulled = false;

  const wireGeometry = new BufferGeometry();
  wireGeometry.setAttribute("position", new BufferAttribute(new Float32Array(wires), 3));
  const cables = new LineSegments(wireGeometry, new LineBasicMaterial({ color: wire, transparent: true, opacity: 0.8 }));
  cables.frustumCulled = false;

  const shape = buildCarrier();
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", shape.getAttribute("position"));
  geometry.setIndex(shape.getIndex());
  geometry.instanceCount = carriers.length;
  const attribute = (name: string, read: (carrier: (typeof carriers)[number]) => number[]) => {
    const values = new InstancedBufferAttribute(new Float32Array(carriers.flatMap(read)), 3);
    geometry.setAttribute(name, values);
    return values;
  };
  const ends = [attribute("aFrom", ({ from }) => from.toArray()), attribute("aMid", ({ mid }) => mid.toArray()), attribute("aTo", ({ to }) => to.toArray())];
  attribute("aBody", ({ kind }) => kind.body);
  attribute("aTint", ({ kind }) => {
    let color = kind.color;
    if (look !== "satellite") {
      color = inks.accent;
    }
    return new Color(color).toArray();
  });
  const uniforms = { uTravel: { value: 0 }, uUnit: { value: new Vector3(perMeter, rise * swell, perMeter) }, uDay: { value: 1 }, uFade: { value: 1 } };
  const cabins = new Mesh(geometry, new ShaderMaterial({ vertexShader: CARRIER_VERTEX, fragmentShader: CARRIER_FRAGMENT, uniforms }));
  cabins.frustumCulled = false;

  const here = new Vector3();
  const near = new Vector3();
  /** Porta avanti i veicoli a `seconds` dall'avvio. Le funivie vanno e vengono, gli altri girano. */
  const move = (seconds: number) => {
    uniforms.uTravel.value = seconds / TURN_S;
    for (const { cable, side, length, slot } of shuttles) {
      const trip = (seconds * SHUTTLE_SPEED) / length;
      const phase = trip % 2;
      let share = 1 - Math.abs(1 - phase);
      share = share * share * (3 - 2 * share);
      if (side < 0) {
        share = 1 - share;
      }
      cable(share * length, side, here);
      cable(Math.min(length, share * length + 4), side, near);
      if (near.distanceToSquared(here) === 0) {
        cable(length - 4, side, near);
      }
      // Fermo nel proprio tratto: gli estremi danno solo la direzione.
      ends[0]!.setXYZ(slot, here.x - (near.x - here.x), here.y, here.z - (near.z - here.z));
      ends[1]!.setXYZ(slot, here.x, here.y, here.z);
      ends[2]!.setXYZ(slot, near.x, here.y, near.z);
    }
    if (shuttles.length > 0) {
      ends.forEach((values) => { values.needsUpdate = true; });
    }
  };
  move(0);
  const fade = (amount: number) => {
    uniforms.uFade.value = amount;
    poles.material.opacity = amount;
    cables.material.opacity = amount * 0.8;
  };
  return { poles, cables, cabins, uniforms, move, fade };
}
