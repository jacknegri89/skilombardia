import { BufferAttribute, BufferGeometry, NoColorSpace, ShaderMaterial, type Texture } from "three";
import { loadPhoto } from "@/experience/shared/photoTexture";
import type { Mountain } from "./mountain";

/** Distanza fra due alberi vicini, in metri. */
const SPACING = 19;
const CLEARING = 26;
/** Oltre questa quota gli alberi rimpiccioliscono e poi finiscono, anche se la maschera ne segna qualcuno. */
const TREELINE = { from: 1700, to: 2400 };
/** Sotto questa fascia il bosco è di faggi e castagni spogli, e la neve sui rami non resta. */
const BARE = { from: 950, to: 1500 };
const COARSE = 96;

export interface Tree {
  u: number;
  v: number;
  /** Quota del terreno e altezza dell'albero, in metri. */
  elevation: number;
  height: number;
  /** Larghezza della chioma rispetto all'altezza. */
  girth: number;
  turn: number;
  /** 0 abete scuro, 1 larice o latifoglia spoglia, bruni. */
  larch: number;
  /** Neve sui rami, 0-1. */
  snow: number;
}

/** Quota di bosco in ogni punto, da scripts/build-forests.mjs. Null se manca: il modello resta valido, senza alberi. */
export async function loadWood(slug: string): Promise<Texture | null> {
  try {
    const texture = await loadPhoto(`/sat/${slug}-bosco.webp`, 1);
    texture.colorSpace = NoColorSpace;
    return texture;
  } catch (error) {
    console.error("Maschera dei boschi non disponibile", error);
    return null;
  }
}

function createRandom(start: number): () => number {
  let seed = start;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Distanza in metri dalla discesa, su una griglia rada: basta per decidere quanto è fitto il bosco. */
function pathDistances({ model }: Mountain): Float32Array {
  const out = new Float32Array(COARSE * COARSE);
  for (let i = 0; i < out.length; i++) {
    const u = ((i % COARSE) + 0.5) / COARSE;
    const v = (Math.floor(i / COARSE) + 0.5) / COARSE;
    let nearest = Infinity;
    for (const point of model.path) {
      nearest = Math.min(nearest, (point[0] - u) ** 2 + (point[1] - v) ** 2);
    }
    out[i] = Math.sqrt(nearest) * model.extent;
  }
  return out;
}

function onRun({ model: { path, extent } }: Mountain, u: number, v: number): boolean {
  const limit = (CLEARING / extent) ** 2;
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1]!;
    const dx = path[i]![0] - from[0];
    const dy = path[i]![1] - from[1];
    const t = Math.min(1, Math.max(0, ((u - from[0]) * dx + (v - from[1]) * dy) / Math.max(dx * dx + dy * dy, 1e-12)));
    if ((u - from[0] - dx * t) ** 2 + (v - from[1] - dy * t) ** 2 < limit) {
      return true;
    }
  }
  return false;
}

/** Sceglie `count` posti fra tutti quelli a bosco, preferendo quelli entro `dense` metri dalla discesa: più in là basta la foto. Sempre gli stessi per lo stesso comprensorio. */
export function plantTrees(mountain: Mountain, woodAt: (u: number, v: number) => number, count: number, dense: number): Tree[] {
  const { model } = mountain;
  const random = createRandom(7);
  const distances = pathDistances(mountain);
  const cells = Math.floor(model.extent / SPACING);
  const us: number[] = [];
  const vs: number[] = [];
  const ranks: number[] = [];
  for (let i = 0; i < cells * cells; i++) {
    const u = ((i % cells) + random()) / cells;
    const v = (Math.floor(i / cells) + random()) / cells;
    const luck = random();
    if (woodAt(u, v) < 0.35 + random() * 0.3) {
      continue;
    }
    const distance = distances[Math.min(COARSE - 1, Math.floor(v * COARSE)) * COARSE + Math.min(COARSE - 1, Math.floor(u * COARSE))]!;
    if (distance < 250 && onRun(mountain, u, v)) {
      continue;
    }
    // Estrazione pesata: chi pesa di più ha quasi sempre un rango più alto.
    const weight = 1 / (1 + (distance / dense) ** 3);
    us.push(u);
    vs.push(v);
    ranks.push(Math.log(luck + 1e-9) / weight);
  }
  // Basta sapere dove cade il taglio: ordinare tutti i posti costerebbe più che sceglierli.
  const threshold = Float64Array.from(ranks).sort()[Math.max(0, ranks.length - count)] ?? 0;
  return us.flatMap((u, i) => {
    if (ranks[i]! < threshold) {
      return [];
    }
    const v = vs[i]!;
    const elevation = mountain.elevationAt(u, v);
    const high = Math.min(1, Math.max(0, (elevation - TREELINE.from) / (TREELINE.to - TREELINE.from)));
    if (high === 1) {
      return [];
    }
    const low = 1 - Math.min(1, Math.max(0, (elevation - BARE.from) / (BARE.to - BARE.from)));
    return [{
      u,
      v,
      elevation,
      height: (24 + random() ** 1.5 * 20) * (1 - high * 0.55),
      girth: 0.36 + random() * 0.16,
      turn: random() * Math.PI * 2,
      larch: Number(random() < 0.1 + high * 0.5 + low * 0.6) * (0.6 + random() * 0.4),
      snow: random() * (1 - low),
    }];
  });
}

/** Palchi di rami dal basso: quota della base, quota della punta, raggio. */
const TIERS = [
  [0.1, 0.46, 0.5],
  [0.28, 0.64, 0.41],
  [0.48, 0.83, 0.29],
  [0.68, 1, 0.17],
] as const;
const BRANCHES = 5;

/** Un abete alto 1 e largo 1: palchi a stella, con i rami che pendono e gli spazi vuoti fra l'uno e l'altro. */
export function buildConifer(tiers: number): BufferGeometry {
  const positions: number[] = [];
  const rims: number[] = [];
  const points = BRANCHES * 2;
  TIERS.slice(TIERS.length - tiers).forEach(([low, high, radius], tier) => {
    const rim = Array.from({ length: points }, (_, i) => {
      const angle = ((i + tier * 0.7) / points) * Math.PI * 2;
      const branch = i % 2 === 0;
      const reach = radius * (0.58 + Number(branch) * (0.42 - ((i * 7 + tier * 3) % 4) * 0.04));
      return [Math.cos(angle) * reach, low + Number(!branch) * 0.07, Math.sin(angle) * reach] as const;
    });
    rim.forEach((point, i) => {
      positions.push(0, high, 0, ...rim[(i + 1) % points]!, ...point);
      rims.push(0, 1, 1);
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aRim", new BufferAttribute(new Float32Array(rims), 1));
  geometry.computeVertexNormals();
  return geometry;
}

const VERTEX = /* glsl */ `
attribute float aRim;
attribute vec2 aKind;
varying float vRim;
varying float vRise;
varying vec2 vKind;
varying vec3 vNormalWorld;
varying float vFar;
void main() {
  vRim = aRim;
  vRise = position.y;
  vKind = aKind;
  vNormalWorld = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  // Altezza dell'albero rispetto alla distanza: sotto pochi pixel contano solo i colori medi.
  vFar = smoothstep(0.022, 0.006, length(instanceMatrix[1].xyz) / -seen.z);
  gl_Position = projectionMatrix * seen;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSunColor;
uniform float uDay;
uniform float uFade;
varying float vRim;
varying float vRise;
varying vec2 vKind;
varying vec3 vNormalWorld;
varying float vFar;
void main() {
  // All'apparizione gli alberi crescono di numero, senza trasparenze da ordinare.
  if (uFade < 1.0 && fract(sin(dot(vKind, vec2(91.7, 47.3))) * 4375.5) > uFade) discard;
  vec3 normal = normalize(vNormalWorld);
  vec3 needles = mix(vec3(0.028, 0.048, 0.026), vec3(0.062, 0.08, 0.036), fract(vKind.y * 7.0));
  needles = mix(needles, vec3(0.13, 0.085, 0.05), vKind.x);
  // Scuro vicino al tronco, dove i palchi si fanno ombra; più chiaro in punta ai rami.
  needles *= mix(0.4, 1.35, vRim) * mix(0.6, 1.1, vRise);
  float snow = smoothstep(0.45, 1.0, vRim + (vKind.y - 0.75) * 0.7) * smoothstep(0.25, 0.6, normal.y) * (1.0 - vKind.x * 0.8);
  snow *= smoothstep(0.0, 0.3, vKind.y);
  snow = mix(snow, 0.1 * vKind.y, vFar);
  vec3 tone = mix(needles, vec3(0.6, 0.67, 0.74), snow * 0.5);
  float lit = mix(smoothstep(-0.25, 0.95, dot(normal, normalize(uSun))), 0.5, vFar * 0.7);
  vec3 light = mix(vec3(0.46, 0.58, 0.8), uSunColor * 1.25, lit);
  tone *= mix(vec3(0.2, 0.27, 0.44), light, uDay);
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
}
`;

export function createForestMaterial() {
  const uniforms = { uSun: { value: [0.42, 0.55, 0.66] }, uSunColor: { value: [1.05, 1, 0.94] }, uDay: { value: 1 }, uFade: { value: 1 } };
  return { material: new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: 2 }), uniforms };
}
