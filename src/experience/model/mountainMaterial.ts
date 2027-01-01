import { Color, ShaderMaterial, Vector3, type IUniform, type Texture } from "three";
import { NOISE, noiseUniform } from "@/experience/map/glsl";
import type { Mountain } from "./mountain";

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
varying float vElevation;
void main() {
  vUv = uv;
  vElevation = position.y;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uNow;
uniform sampler2D uBefore;
uniform sampler2D uNormals;
uniform vec3 uHazeColor;
uniform vec3 uSunColor;
uniform vec3 uSun;
uniform vec2 uHaze;
uniform float uSplit;
uniform float uDay;
uniform float uFade;
uniform float uFeather;
uniform float uDetail;
uniform float uTime;
uniform float uClouds;
uniform int uLook;
uniform float uRound;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uTint;
uniform vec3 uAccent;
varying vec2 vUv;
varying vec3 vWorld;
varying float vElevation;
${NOISE}
float contour(float step) {
  float value = vElevation / step;
  float distanceToLine = abs(fract(value - 0.5) - 0.5) / max(fwidth(value), 0.0001);
  return 1.0 - smoothstep(0.5, 1.6, distanceToLine);
}

/** Quattro inchiostri piatti, come una litografia di viaggio. */
vec3 printed(float bright, float lit) {
  float grain = (vnoise(vUv * 150.0) - 0.5) * 0.09;
  float value = smoothstep(-0.1, 1.0, lit) * 0.62 + smoothstep(0.03, 0.5, bright) * 0.5 + grain;
  vec3 tone = mix(uInk, uTint, smoothstep(0.36, 0.38, value));
  tone = mix(tone, uAccent, smoothstep(0.58, 0.6, value));
  return mix(tone, uPaper, smoothstep(0.76, 0.78, value));
}

/** Carta topografica: curve ogni 25 m, direttrici ogni 100, bosco in tinta. */
vec3 surveyed(float bright, float lit) {
  vec3 tone = uPaper * mix(0.8, 1.04, smoothstep(0.0, 0.95, lit));
  float wood = (1.0 - smoothstep(0.02, 0.12, bright)) * 0.5;
  tone = mix(tone, uTint, wood);
  tone = mix(tone, uAccent, contour(25.0) * 0.42);
  return mix(tone, uAccent, contour(100.0) * 0.95);
}

/** Notturna di gara: luna di taglio e curve luminose. */
vec3 floodlit(float bright, float lit) {
  float moon = smoothstep(0.1, 1.0, lit);
  vec3 tone = mix(uInk, uTint, moon * (0.35 + smoothstep(0.05, 0.6, bright) * 0.65));
  tone = mix(tone, uPaper, contour(50.0) * 0.16 * (0.4 + moon));
  return mix(tone, uAccent, contour(250.0) * 0.8);
}

void main() {
  if (uRound > 0.0 && length(vUv - 0.5) > uRound) discard;
  vec3 photo = texture2D(uNow, vUv).rgb;
  if (uSplit < 1.0) {
    vec3 before = texture2D(uBefore, vUv).rgb;
    photo = mix(photo, before, step(vUv.x, 1.0 - uSplit));
  }
  vec3 normal = normalize(texture2D(uNormals, vUv).rgb * 2.0 - 1.0);
  float lit = dot(normal, normalize(uSun));
  float reach = distance(cameraPosition, vWorld);

  // Vicino alla camera i 10 metri per pixel del satellite non bastano: grana di neve e di chiome.
  float bright = dot(photo, vec3(0.3, 0.5, 0.2));
  float near = 1.0 - smoothstep(uDetail * 0.25, uDetail, reach);
  float fine = vnoise(vUv * 900.0) - 0.5;
  float coarse = fbm(vUv * 260.0) - 0.5;
  float rough = mix(0.75, 0.13, smoothstep(0.12, 0.6, bright));
  photo *= 1.0 + (fine * 0.7 + coarse) * rough * near;

  // La luce della foto è quella del mattino del passaggio: qui si aggiunge solo quella dell'ora scelta.
  vec3 light = mix(vec3(0.42, 0.54, 0.74), uSunColor, smoothstep(0.15, 0.98, lit));
  vec3 tone = photo * mix(vec3(0.2, 0.27, 0.44), light, uDay);
  float drift = fbm(vUv * 9.0 + vec2(uTime * 0.03, uTime * 0.008));
  tone *= 1.0 - smoothstep(0.5, 0.75, drift) * 0.3 * uClouds;
  vec2 grid = vUv * 2600.0;
  float crystal = 1.0 - smoothstep(0.08, 0.3, length(fract(grid) - 0.5));
  float glint = step(0.985, hash21(floor(grid))) * crystal * smoothstep(0.45, 0.8, bright) * near * smoothstep(0.7, 1.8, reach);
  tone += glint * 0.4 * uDay * step(0.0, sin(uTime * 2.0 + hash21(floor(grid) + 3.0) * 40.0));

  // Ginocchio morbido: la neve al sole resta chiara senza perdere il disegno dei pendii.
  tone = min(tone, 0.55 + (tone - 0.55) * 0.42);
  if (uLook == 1) tone = printed(bright, lit);
  if (uLook == 2) tone = surveyed(bright, lit);
  if (uLook == 3) tone = floodlit(bright, lit);

  float haze = smoothstep(uHaze.x, uHaze.y, reach);
  tone = mix(tone, uHazeColor, haze);

  float alpha = uFade;
  if (uFeather > 0.0) {
    vec2 edge = smoothstep(0.0, uFeather, vUv) * smoothstep(0.0, uFeather, 1.0 - vUv);
    alpha *= smoothstep(0.0, 0.8, edge.x * edge.y);
  }
  gl_FragColor = vec4(tone, alpha);
  #include <colorspace_fragment>
}
`;

/** Rese del rilievo, nell'ordine usato dallo shader. */
export const LOOKS = ["satellite", "stampa", "carta", "notte"] as const;
export type Look = (typeof LOOKS)[number];

export interface Inks {
  paper: string;
  ink: string;
  tint: string;
  accent: string;
}

const DEFAULT_INKS: Inks = { paper: "#eef3f4", ink: "#10262f", tint: "#2a7391", accent: "#f3b33d" };

export interface MountainMaterialOptions {
  now: Texture;
  before?: Texture;
  /** Bordo sfumato in uv, per fondere il riquadro con il terreno attorno. */
  feather?: number;
  /** Distanza dalla camera entro cui si vede la grana. */
  detail: number;
  look?: Look;
  inks?: Inks;
  /** Raggio in uv del taglio circolare; 0 lascia il riquadro. */
  round?: number;
}

export type MountainUniforms = Record<
  "uNow" | "uBefore" | "uNormals" | "uHazeColor" | "uSunColor" | "uSun" | "uHaze" | "uSplit" | "uDay" | "uFade" | "uFeather" | "uDetail" | "uTime" | "uClouds" | "uLook" | "uRound" | "uPaper" | "uInk" | "uTint" | "uAccent",
  IUniform
>;

export function createMountainMaterial(mountain: Mountain, { now, before = now, feather = 0, detail, look = "satellite", inks = DEFAULT_INKS, round = 0 }: MountainMaterialOptions) {
  const uniforms: MountainUniforms = {
    uNow: { value: now },
    uBefore: { value: before },
    uNormals: { value: mountain.normals },
    uHazeColor: { value: new Vector3(0.45, 0.62, 0.72) },
    uSunColor: { value: new Vector3(1.05, 1, 0.94) },
    uSun: { value: new Vector3(0.42, 0.55, 0.66) },
    uHaze: { value: [1e5, 2e5] },
    uSplit: { value: 1 },
    uDay: { value: 1 },
    uFade: { value: 1 },
    uFeather: { value: feather },
    uDetail: { value: detail },
    uTime: { value: 0 },
    uClouds: { value: 0 },
    uLook: { value: LOOKS.indexOf(look) },
    uRound: { value: round },
    uPaper: { value: new Color(inks.paper) },
    uInk: { value: new Color(inks.ink) },
    uTint: { value: new Color(inks.tint) },
    uAccent: { value: new Color(inks.accent) },
  };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: feather > 0,
    uniforms: { ...uniforms, uNoise: noiseUniform },
  });
  return { material, uniforms };
}
