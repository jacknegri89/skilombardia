import { Color, DataTexture, ShaderMaterial, Vector3, type IUniform, type Texture } from "three";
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
uniform sampler2D uWood;
uniform float uExtent;
uniform vec3 uHazeColor;
uniform vec3 uSunColor;
uniform vec3 uSun;
uniform vec2 uHaze;
uniform float uSplit;
uniform float uDay;
uniform float uFade;
uniform float uFeather;
uniform float uRim;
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

/** Foto resa nitida: toglie la sfocatura dell'ingrandimento sottraendo una copia più morbida. */
vec3 crisp(sampler2D map, vec2 at, float amount) {
  vec3 tone = texture2D(map, at).rgb;
  vec3 sharp = tone + (tone - textureLod(map, at, 2.2).rgb) * amount;
  return clamp(sharp, tone * 0.72, tone * 1.3 + 0.02);
}

/** Pendenza delle asperità più piccole di ciò che il rilievo misura. */
vec2 bumps(vec2 p) {
  float here = fbm(p);
  return vec2(fbm(p + vec2(0.07, 0.0)) - here, fbm(p + vec2(0.0, 0.07)) - here);
}

void main() {
  if (uRound > 0.0 && length(vUv - 0.5) > uRound) discard;
  float reach = distance(cameraPosition, vWorld);
  float near = 1.0 - smoothstep(uDetail * 0.25, uDetail, reach);
  vec2 metres = vUv * uExtent;

  // Il satellite vede 10 metri per pixel: da vicino i contorni si frastagliano, così non sembrano macchie sfocate.
  vec2 fray = vec2(vnoise(metres / 13.0), vnoise(metres / 13.0 + 11.7)) - 0.5 + (vec2(vnoise(metres / 4.5 + 3.1), vnoise(metres / 4.5 + 23.9)) - 0.5) * 0.6;
  vec2 at = vUv + fray * near * 17.0 / uExtent;
  vec3 photo = crisp(uNow, at, near * 0.8);
  if (uSplit < 1.0) {
    photo = mix(photo, crisp(uBefore, at, near * 0.8), step(vUv.x, 1.0 - uSplit));
  }
  vec3 normal = normalize(texture2D(uNormals, vUv).rgb * 2.0 - 1.0);
  float bright = dot(photo, vec3(0.3, 0.5, 0.2));
  float snow = smoothstep(0.16, 0.5, bright);
  float wood = texture2D(uWood, at).r;
  float steep = smoothstep(0.1, 0.45, 1.0 - normal.y);
  float rock = (1.0 - snow) * (1.0 - wood) * (0.35 + steep * 0.65);

  // Gobbe della neve e spigoli di roccia: cambiano la luce, non la forma.
  vec2 rough = bumps(metres / 46.0) * mix(1.1, 3.4, rock) + bumps(metres / 11.0 + 5.3) * mix(0.55, 2.6, rock);
  normal = normalize(normal - vec3(rough.x, 0.0, rough.y) * near * 1.7);
  float lit = dot(normal, normalize(uSun));

  float fine = vnoise(metres / 6.0) - 0.5;
  float coarse = fbm(metres / 30.0) - 0.5;
  photo *= 1.0 + (fine * 0.7 + coarse) * mix(0.1, 0.55, 1.0 - snow) * near;
  // Strati di roccia, a quota quasi costante.
  float strata = vnoise(vec2(metres.x / 120.0 + metres.y / 160.0, vElevation / 9.0 + coarse * 2.0)) - 0.5;
  photo *= 1.0 + strata * rock * 0.9 * near;
  // Sotto gli alberi la neve è in ombra e a chiazze; il bosco ombreggia anche il prato accanto.
  float shade = texture2D(uWood, at + uSun.xz * 26.0 / uExtent).r * (1.0 - wood);
  photo *= 1.0 - wood * near * (0.3 + 0.35 * smoothstep(-0.15, 0.2, coarse));
  photo *= mix(vec3(1.0), vec3(0.52, 0.62, 0.78), shade * near * 0.8);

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
    float inside = edge.x * edge.y;
    // Al bordo la resa torna quella della mappa attorno, così non si vede il riquadro.
    tone = mix(texture2D(uNow, vUv).rgb * uRim * mix(vec3(0.24, 0.33, 0.55), vec3(1.0), uDay), tone, smoothstep(0.1, 1.0, inside));
    alpha *= smoothstep(0.0, 0.7, inside);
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

export const DEFAULT_INKS: Inks = { paper: "#eef3f4", ink: "#10262f", tint: "#2a7391", accent: "#f3b33d" };

export interface MountainMaterialOptions {
  now: Texture;
  before?: Texture;
  /** Bordo sfumato in uv, per fondere il riquadro con il terreno attorno. */
  feather?: number;
  /** Luminosità della foto al bordo sfumato, per pareggiare il terreno attorno. */
  rim?: number;
  /** Quota di bosco in ogni punto: ombre e sottobosco. */
  wood?: Texture | null;
  /** Distanza dalla camera entro cui si vede la grana. */
  detail: number;
  look?: Look;
  inks?: Inks;
  /** Raggio in uv del taglio circolare; 0 lascia il riquadro. */
  round?: number;
}

export type MountainUniforms = Record<
  "uNow" | "uBefore" | "uNormals" | "uWood" | "uExtent" | "uHazeColor" | "uSunColor" | "uSun" | "uHaze" | "uSplit" | "uDay" | "uFade" | "uFeather" | "uRim" | "uDetail" | "uTime" | "uClouds" | "uLook" | "uRound" | "uPaper" | "uInk" | "uTint" | "uAccent",
  IUniform
>;

const noWood = new DataTexture(new Uint8Array(4), 1, 1);
noWood.needsUpdate = true;

export function createMountainMaterial(mountain: Mountain, { now, before = now, wood, feather = 0, rim = 1, detail, look = "satellite", inks = DEFAULT_INKS, round = 0 }: MountainMaterialOptions) {
  const uniforms: MountainUniforms = {
    uNow: { value: now },
    uBefore: { value: before },
    uNormals: { value: mountain.normals },
    uWood: { value: wood ?? noWood },
    uExtent: { value: mountain.model.extent },
    uHazeColor: { value: new Vector3(0.45, 0.62, 0.72) },
    uSunColor: { value: new Vector3(1.05, 1, 0.94) },
    uSun: { value: new Vector3(0.42, 0.55, 0.66) },
    uHaze: { value: [1e5, 2e5] },
    uSplit: { value: 1 },
    uDay: { value: 1 },
    uFade: { value: 1 },
    uFeather: { value: feather },
    uRim: { value: rim },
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
