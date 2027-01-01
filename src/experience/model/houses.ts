import { BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedMesh, Object3D, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, type IUniform } from "three";
import type { LiftLine } from "./lifts";
import type { Inks, Look } from "./mountainMaterial";

/** Passi del lato del riquadro, come in scripts/build-villages.mjs. */
const UNITS = 65_535;
const FIELDS = 6;

export interface House {
  u: number;
  v: number;
  /** Metri; l'angolo è quello del lato lungo, in radianti. */
  length: number;
  width: number;
  angle: number;
  height: number;
}

export interface Village {
  houses: House[];
  lifts: LiftLine[];
}

interface VillageFile {
  houses: number[];
  lifts: number[][];
}

export function unpackVillage({ houses, lifts }: VillageFile): Village {
  return {
    houses: Array.from({ length: Math.floor(houses.length / FIELDS) }, (_, i) => {
      const [u, v, length, width, angle, height] = houses.slice(i * FIELDS, (i + 1) * FIELDS) as [number, number, number, number, number, number];
      return { u: u / UNITS, v: v / UNITS, length: length / 10, width: width / 10, angle: (angle * Math.PI) / 180, height: height / 10 };
    }),
    lifts: lifts.map(([kind = 0, ...rest]) => ({
      kind,
      points: Array.from({ length: Math.floor(rest.length / 3) }, (_, i) => ({ u: rest[i * 3]! / UNITS, v: rest[i * 3 + 1]! / UNITS, pylon: rest[i * 3 + 2] === 1 })),
    })),
  };
}

const villages = new Map<string, Promise<Village | null>>();

async function fetchVillage(slug: string): Promise<Village | null> {
  try {
    const response = await fetch(`/sat/${slug}-paese.json`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return unpackVillage((await response.json()) as VillageFile);
  } catch (error) {
    console.error("Case e impianti non disponibili", error);
    villages.delete(slug);
    return null;
  }
}

/** Case e impianti del comprensorio. Null se il file non si legge: il modello resta valido senza. */
export function loadVillage(slug: string): Promise<Village | null> {
  // La stessa promessa a ogni chiamata: `use` in ModelCanvas ripartirebbe da capo all'infinito.
  const request = villages.get(slug) ?? fetchVillage(slug);
  villages.set(slug, request);
  return request;
}

/** Dove e quanto grande si disegna: lo stesso paese sta nel volo e, ingrandito, sulla mappa. */
export interface Setting {
  /** Lato del riquadro in unità della scena. */
  width: number;
  extent: number;
  /** Unità della scena per metro di altezza di case e piloni. */
  rise: number;
  /** Quota del terreno nella scena e, in metri, quella vera. */
  groundAt: (u: number, v: number) => number;
  elevationAt: (u: number, v: number) => number;
}

/** Casa lunga 1 (x), larga 1 (z). La y è un livello: 0 terra, 1 gronda, 2 colmo. */
function buildHouse(): BufferGeometry {
  const positions: number[] = [];
  const roofs: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], roof: number) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    roofs.push(...Array<number>(6).fill(roof));
  };
  const h = 0.5;
  const eave = 0.56;
  for (const side of [-1, 1]) {
    quad([-h, 0, side * h], [h, 0, side * h], [h, 1, side * h], [-h, 1, side * h], 0);
    quad([side * h, 0, -h], [side * h, 0, h], [side * h, 1, h], [side * h, 1, -h], 0);
    positions.push(side * h, 1, -h, side * h, 1, h, side * h, 2, 0);
    roofs.push(0, 0, 0);
    quad([-eave, 1, side * eave], [eave, 1, side * eave], [eave, 2, 0], [-eave, 2, 0], 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aRoof", new BufferAttribute(new Float32Array(roofs), 1));
  return geometry;
}

/** 1 a notte fatta, 0 di giorno: la notte del sito resta chiara, quindi uDay non scende mai a zero. */
const DARK = /* glsl */ `
uniform float uDay;
uniform float uInked;
float dark() { return max(uInked, 1.0 - smoothstep(0.45, 0.85, uDay)); }
`;

const VERTEX = /* glsl */ `
attribute float aRoof;
/** Quota della gronda sul colmo, seme e neve; poi lunghezza, altezza e larghezza in metri. */
attribute vec3 aHouse;
attribute vec3 aSize;
varying vec3 vWorld;
varying vec3 vWall;
varying float vRoof;
varying float vSnow;
varying float vSeed;
void main() {
  // Le fondamenta scendono sotto il prato, così sui pendii la casa non resta sospesa.
  float level = -0.55;
  if (position.y > 0.5) level = aHouse.x;
  if (position.y > 1.5) level = 1.0;
  vRoof = aRoof;
  vSeed = aHouse.y;
  vSnow = aHouse.z;
  vWall = vec3((position.x + 0.5) * aSize.x, level * aSize.y, (position.z + 0.5) * aSize.z);
  vec4 world = modelMatrix * instanceMatrix * vec4(position.x, level, position.z, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT = /* glsl */ `
${DARK}
uniform vec3 uSun;
uniform float uFade;
uniform vec3 uWallInk;
uniform vec3 uRoofInk;
uniform vec3 uGlow;
varying vec3 vWorld;
varying vec3 vWall;
varying float vRoof;
varying float vSnow;
varying float vSeed;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  if (hash(vSeed + 3.0) > uFade) discard;
  vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float lit = smoothstep(-0.2, 0.95, dot(normal, normalize(uSun)));

  // Intonaco chiaro, legno scuro o pietra; tegole in basso, ardesia in quota.
  vec3 wall = mix(vec3(0.72, 0.63, 0.49), vec3(0.8, 0.77, 0.71), hash(vSeed));
  wall = mix(wall, vec3(0.2, 0.11, 0.06), step(0.62, hash(vSeed + 1.0)));
  wall = mix(wall, vec3(0.34, 0.32, 0.3), step(0.85, hash(vSeed + 2.0)));
  vec3 roof = mix(vec3(0.34, 0.14, 0.08), vec3(0.13, 0.13, 0.14), clamp(vSnow * 1.6 + hash(vSeed + 4.0) * 0.5, 0.0, 1.0));
  roof = mix(roof, vec3(0.8, 0.86, 0.92), smoothstep(0.35, 0.95, vSnow * 0.75 + (hash(vSeed + 5.0) - 0.5) * 0.9) * 0.9);
  wall = mix(wall, uWallInk, uInked);
  roof = mix(roof, uRoofInk, uInked);
  vec3 light = mix(vec3(0.42, 0.53, 0.74), vec3(1.16, 1.08, 0.98), lit);
  vec3 tone = mix(wall, roof, vRoof) * mix(vec3(0.16, 0.22, 0.38), light, uDay);

  // Ombra al piede, che stacca le case dalla neve.
  tone *= mix(1.0, mix(0.5, 1.0, smoothstep(0.0, 3.0, vWall.y)), 1.0 - vRoof);

  // Una finestra ogni tre metri; da lontano resta solo il loro colore medio.
  vec2 cell = vec2(vWall.x + vWall.z, vWall.y) / 3.0;
  vec2 inside = fract(cell);
  float pane = step(0.3, inside.x) * step(inside.x, 0.7) * step(0.28, inside.y) * step(inside.y, 0.74);
  float on = step(0.45, hash(floor(cell.x) * 7.0 + floor(cell.y) * 31.0 + vSeed * 13.0));
  float blur = smoothstep(0.3, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
  pane = mix(pane, 0.18, blur) * (1.0 - vRoof) * step(0.0, vWall.y);
  on = mix(on, 0.55, blur);
  tone = mix(tone, vec3(0.05, 0.07, 0.09), pane * 0.7 * uDay * (1.0 - uInked));
  tone += uGlow * pane * on * dark() * 1.6;
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
}
`;

/** Chiarore attorno alle case abitate: dall'alto i muri quasi non si vedono, e con loro le finestre. */
const LIGHT_VERTEX = /* glsl */ `
${DARK}
uniform float uFade;
uniform float uPixels;
/** Diametro nella scena e seme. */
attribute vec2 aLight;
varying float vPower;
void main() {
  vec4 view = viewMatrix * modelMatrix * vec4(position, 1.0);
  // Un passo verso la camera, o il tetto della casa taglierebbe il suo stesso chiarore.
  view.xyz *= 1.0 - aLight.x * 0.4 / max(length(view.xyz), 0.001);
  gl_Position = projectionMatrix * view;
  float size = uPixels * projectionMatrix[1][1] * aLight.x / gl_Position.w;
  gl_PointSize = clamp(size, 2.0, 64.0);
  // Sotto i due pixel il punto non rimpicciolisce più: si affievolisce.
  vPower = dark() * uFade * (0.45 + 0.55 * fract(aLight.y * 7.31)) * clamp(size / 2.0, 0.35, 1.0);
}
`;

const LIGHT_FRAGMENT = /* glsl */ `
uniform vec3 uGlow;
varying float vPower;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float halo = pow(max(0.0, 1.0 - away), 2.2);
  gl_FragColor = vec4(uGlow, 1.0);
  #include <colorspace_fragment>
  // Somma luce ma copre anche un po' ciò che ha sotto: solo sommando, le case fitte diventerebbero bianche.
  float amount = vPower * halo * 0.9;
  gl_FragColor = vec4(gl_FragColor.rgb * amount, amount * 0.74);
}
`;

/** Una casa su tre è spenta: molte sono seconde case, stalle e box. */
const LIT_SHARE = 0.67;
/** Diametro del chiarore rispetto alla casa. */
const HALO = 2.1;

/** Le rese a inchiostro usano i colori della scheda; di notte le finestre prendono l'accento. */
function inksOf(look: Look, { paper, ink, tint, accent }: Inks): Record<"uWallInk" | "uRoofInk" | "uGlow", IUniform<Color>> {
  let colors = [ink, ink, "#000000"];
  if (look === "notte") {
    colors = [tint, paper, accent];
  }
  if (look === "satellite") {
    colors = [ink, ink, "#ffb45c"];
  }
  const [wall, roof, glow] = colors.map((color) => ({ value: new Color(color) })) as [IUniform<Color>, IUniform<Color>, IUniform<Color>];
  return { uWallInk: wall, uRoofInk: roof, uGlow: glow };
}

/** Sopra questa quota d'inverno i tetti sono bianchi; sotto la prima quasi mai. */
const SNOWY = { from: 800, to: 1500 };
/** Pendenza delle falde: quota del colmo sulla gronda per metro di mezza larghezza. */
const PITCH = 0.55;

/** Oltre questo ingrandimento le case vicine si coprirebbero. */
const CROWDED = 1.5;

/** Come su una carta: se ogni casa è più grande del vero se ne disegnano meno, le prime dell'elenco. */
export function thinOut(houses: House[], extent: number, swell: number): House[] {
  if (swell <= CROWDED) {
    return houses;
  }
  const cell = (40 * swell) / extent;
  const grid = new Map<string, House[]>();
  return houses.filter((house) => {
    const col = Math.floor(house.u / cell);
    const row = Math.floor(house.v / cell);
    for (let x = col - 1; x <= col + 1; x++) {
      for (let y = row - 1; y <= row + 1; y++) {
        for (const other of grid.get(`${x},${y}`) ?? []) {
          const room = ((house.length + house.width + other.length + other.width) / 4) * swell * 0.8;
          if (Math.hypot(house.u - other.u, house.v - other.v) * extent < room) {
            return false;
          }
        }
      }
    }
    const key = `${col},${row}`;
    grid.set(key, [...(grid.get(key) ?? []), house]);
    return true;
  });
}

/** Tutte le case in un solo disegno. `swell` le ingrandisce dove a misura vera sarebbero un pixel. */
export function buildVillage(all: House[], { width, extent, rise, groundAt, elevationAt }: Setting, swell: number, look: Look, inks: Inks) {
  const houses = thinOut(all, extent, swell);
  const perMeter = (width / extent) * swell;
  const geometry = buildHouse();
  const uniforms = { uSun: { value: [0.42, 0.55, 0.66] }, uDay: { value: 1 }, uFade: { value: 1 }, uInked: { value: Number(look !== "satellite") }, ...inksOf(look, inks) };
  const mesh = new InstancedMesh(geometry, new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: DoubleSide }), houses.length);
  const data = new Float32Array(houses.length * 3);
  const sizes = new Float32Array(houses.length * 3);
  const dummy = new Object3D();
  const lamps: number[] = [];
  const halos: number[] = [];
  houses.forEach(({ u, v, length, width: breadth, angle, height }, i) => {
    // I capannoni hanno tetti quasi piani: la falda non cresce oltre una casa normale.
    const roof = Math.min((breadth / 2) * PITCH, height * 0.42, 4);
    const snow = Math.min(1, Math.max(0, (elevationAt(u, v) - SNOWY.from) / (SNOWY.to - SNOWY.from)));
    dummy.position.set((u - 0.5) * width, groundAt(u, v), (v - 0.5) * width);
    dummy.rotation.y = -angle;
    dummy.scale.set(length * perMeter, height * rise * swell, breadth * perMeter);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    data.set([1 - roof / height, (i * 0.618034) % 1, snow], i * 3);
    sizes.set([length, height, breadth], i * 3);
    if ((i * 0.381966) % 1 < LIT_SHARE) {
      lamps.push(dummy.position.x, dummy.position.y + height * rise * swell * 0.5, dummy.position.z);
      halos.push(Math.min(length, 30) * perMeter * HALO, (i * 0.618034) % 1);
    }
  });
  geometry.setAttribute("aHouse", new InstancedBufferAttribute(data, 3));
  geometry.setAttribute("aSize", new InstancedBufferAttribute(sizes, 3));
  mesh.frustumCulled = false;
  const glow = new BufferGeometry();
  glow.setAttribute("position", new BufferAttribute(new Float32Array(lamps), 3));
  glow.setAttribute("aLight", new BufferAttribute(new Float32Array(halos), 2));
  const lights = new Points(glow, new ShaderMaterial({
    vertexShader: LIGHT_VERTEX,
    fragmentShader: LIGHT_FRAGMENT,
    uniforms: { uDay: uniforms.uDay, uInked: uniforms.uInked, uFade: uniforms.uFade, uGlow: uniforms.uGlow, uPixels: { value: 1 } },
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthWrite: false,
  }));
  lights.frustumCulled = false;
  lights.renderOrder = 3;
  /** Di giorno, e nelle rese a inchiostro chiaro, non c'è niente da accendere. */
  const light = (day: number, pixels: number) => {
    lights.visible = look === "notte" || (look === "satellite" && day < 0.85);
    lights.material.uniforms.uPixels!.value = pixels;
  };
  return { mesh, lights, light, uniforms };
}
