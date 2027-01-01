import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGFormat, type IUniform } from "three";

const SIZE = 512;
/** Celle per lato della prima ottava: il disegno si ripete ogni 32 unità. */
const LATTICE = 32;

function createLattice(cells: number, seed: number): Float32Array {
  const values = new Float32Array(cells * cells);
  let state = seed;
  for (let i = 0; i < values.length; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    values[i] = state / 4294967296;
  }
  return values;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Rumore a valori che si richiude sui bordi, così la texture si ripete senza giunte. */
function sampleLattice(lattice: Float32Array, cells: number, u: number, v: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(x - x0);
  const ty = smooth(y - y0);
  const at = (cx: number, cy: number) => lattice[(cy % cells) * cells + (cx % cells)]!;
  const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
  const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
  return top * (1 - ty) + bottom * ty;
}

function createNoiseTexture(): DataTexture {
  const octaves = [0, 1, 2, 3].map((octave) => {
    const cells = LATTICE * 2 ** octave;
    return { cells, weight: 0.5 ** (octave + 1), lattice: createLattice(cells, 71 + octave) };
  });
  const pixels = new Uint8Array(SIZE * SIZE * 2);
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const u = col / SIZE;
      const v = row / SIZE;
      let sum = 0;
      for (const { cells, weight, lattice } of octaves) {
        sum += sampleLattice(lattice, cells, u, v) * weight;
      }
      const i = (row * SIZE + col) * 2;
      pixels[i] = Math.round(sum * 255);
      pixels[i + 1] = Math.round(sampleLattice(octaves[1]!.lattice, octaves[1]!.cells, u, v) * 255);
    }
  }
  const texture = new DataTexture(pixels, SIZE, SIZE, RGFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Condivisa da terreno e nebbia per tutta la vita della pagina. */
export const noiseUniform: IUniform<DataTexture> = { value: createNoiseTexture() };

/** Rumore letto da texture: calcolarlo a ogni pixel dimezzava i fotogrammi al secondo. */
export const NOISE = /* glsl */ `
uniform sampler2D uNoise;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float fbm(vec2 p) { return texture2D(uNoise, p / ${LATTICE.toFixed(1)}).r; }
float vnoise(vec2 p) { return texture2D(uNoise, p / ${(LATTICE * 2).toFixed(1)}).g; }
`;

/**
 * Dove finisce davvero un punto del terreno: rilievo fine o di base, esagerazione, montagne abbassate
 * attorno alla tappa scelta. Terreno e piste la condividono, o le piste resterebbero sospese.
 */
export const SURFACE = /* glsl */ `
uniform vec4 uHole;
uniform float uRelief;
#ifdef DETAIL
uniform vec4 uTile;
uniform vec4 uCorners;
#endif
float awayAt(vec2 place) {
  #ifdef PATCH
  return 0.0;
  #else
  vec2 toHole = abs(place - uHole.xy);
  return smoothstep(uHole.z * 0.98, uHole.z * 1.5, max(toHole.x, toHole.y)) * uHole.w;
  #endif
}
vec3 settle(vec3 point, float base) {
  vec3 world = point;
  #ifdef DETAIL
  vec2 inTile = (point.xz - uTile.xy) / uTile.zw;
  vec2 toHole = abs(point.xz - uHole.xy);
  // Il rilievo fine nasce dagli angoli già circondati da riquadri pronti: verso gli altri torna alla base.
  float detail = mix(mix(uCorners.x, uCorners.y, inTile.x), mix(uCorners.z, uCorners.w, inTile.x), inTile.y);
  detail *= mix(1.0, smoothstep(1.0, 1.3, max(toHole.x, toHole.y) / max(uHole.z, 0.001)), uHole.w);
  world.y = mix(base, point.y, detail);
  #endif
  float away = awayAt(point.xz);
  world.y *= uRelief * mix(1.0, 0.22, away * away);
  return world;
}
`;
