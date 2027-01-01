"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Group, Mesh, ShaderMaterial, Vector4, type DataTexture, type IUniform, type Texture } from "three";
import { backdrop } from "./backdrop";
import { CloseTerrain } from "./CloseTerrain";
import { NOISE, noiseUniform, SURFACE } from "./glsl";
import { WORLD_DEPTH, WORLD_WIDTH, type RegionData } from "./region";
import type { Rig } from "./rig";
import { baseGeometry, createTerrainGrid, TILES } from "./terrainGrid";

/** Riquadro coperto dal modello dettagliato: x, z del centro, semilato, 0-1 di presenza. */
export const patchHole = { value: new Vector4(0, 0, 0, 0) };

/** Luce del giorno all'ora scelta sulla mappa, condivisa con il modello dettagliato. */
export const mapDay = { value: 1 };

/** Esagerazione del rilievo: intera sulla mappa, ridotta da vicino dove i versanti sembrerebbero aghi. */
export const mapRelief = { value: 1 };

/** La foto è scritta più scura per non bruciare la neve al sole: vedi scripts/build-satellite.mjs. */
export const PHOTO_GAIN = 1.25;

/** Fin dove, dal centro al bordo, il dettaglio del comprensorio è del tutto opaco: lì sotto la mappa regionale non serve. */
const COVERED = 0.72;

/** Attorno alla tappa scelta le montagne si abbassano, o quelle vicine alla camera la coprirebbero. */
const VERTEX = /* glsl */ `
${SURFACE}
varying vec2 vUv;
varying vec3 vWorld;
varying float vAway;
#ifdef DETAIL
attribute float aBase;
varying vec2 vTile;
#endif
void main() {
  vUv = position.xz / vec2(${WORLD_WIDTH.toFixed(4)}, ${WORLD_DEPTH.toFixed(4)}) + 0.5;
  vAway = awayAt(position.xz);
  #ifdef DETAIL
  vTile = (position.xz - uTile.xy) / uTile.zw;
  vWorld = settle(position, aBase);
  #else
  vWorld = settle(position, position.y);
  #endif
  // Sotto il dettaglio la mappa regionale si abbassa, o spunterebbe dove il suo rilievo è più grossolano.
  vec2 toHole = abs(position.xz - uHole.xy) / max(uHole.z, 0.001);
  vWorld.y -= (1.0 - smoothstep(${COVERED}, 0.98, max(toHole.x, toHole.y))) * uHole.w * 0.2 * uRelief;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uPhoto;
uniform sampler2D uMask;
uniform sampler2D uWeather;
uniform float uTime;
uniform float uClouds;
uniform float uDay;
uniform vec3 uBackdrop;
uniform vec4 uHole;
varying vec2 vUv;
varying vec3 vWorld;
varying float vAway;
#ifdef DETAIL
uniform sampler2D uClose;
uniform float uFade;
varying vec2 vTile;
#endif
${NOISE}
void main() {
  vec2 toHole = abs(vWorld.xz - uHole.xy);
  if (uHole.w > 0.98 && max(toHole.x, toHole.y) < uHole.z * ${COVERED}) discard;

  vec3 region = texture2D(uMask, vUv).rgb;
  vec3 tone = texture2D(uPhoto, vUv).rgb;
  float grainy = 0.22;
  #ifdef DETAIL
  tone = mix(tone, texture2D(uClose, vTile).rgb, uFade);
  grainy = mix(grainy, 0.08, uFade);
  #endif
  tone *= ${PHOTO_GAIN};
  float reach = distance(cameraPosition, vWorld);

  float grain = vnoise(vWorld.xz * 14.0) - 0.5;
  tone *= 1.0 + grain * grainy * (1.0 - smoothstep(18.0, 46.0, reach));

  float lake = smoothstep(0.35, 0.6, region.b);
  float ripple = vnoise(vWorld.xz * vec2(7.0, 15.0) + vec2(uTime * 0.22, uTime * 0.1));
  vec3 water = mix(vec3(0.012, 0.075, 0.12), vec3(0.03, 0.16, 0.22), ripple);
  water += pow(smoothstep(0.7, 1.0, ripple), 2.0) * 0.35;
  tone = mix(tone, water, lake * 0.85);

  vec4 weather = texture2D(uWeather, vUv);
  float drift = fbm(vWorld.xz * 0.42 + vec2(uTime * 0.05, uTime * 0.012));
  float shade = smoothstep(0.9 - weather.r * 0.55, 1.05 - weather.r * 0.5, drift + weather.r * 0.28);
  tone *= 1.0 - shade * 0.34 * uClouds;

  tone *= mix(vec3(0.24, 0.33, 0.55), vec3(1.0), uDay);

  float land = smoothstep(0.35, 0.65, region.r);
  float grey = dot(tone, vec3(0.3, 0.55, 0.15));
  vec3 outside = mix(vec3(grey), tone, 0.25) * vec3(0.2, 0.29, 0.35) + vec3(0.004, 0.012, 0.018);
  tone = mix(outside, tone, land);
  // Confine regionale come filo di luce.
  float border = smoothstep(0.12, 0.5, region.r) * (1.0 - smoothstep(0.5, 0.88, region.r));
  tone = mix(tone, vec3(0.95, 0.82, 0.5), border * 0.85);

  vec2 edge = smoothstep(0.0, 0.09, vUv) * smoothstep(0.0, 0.09, 1.0 - vUv);
  float ragged = edge.x * edge.y + (fbm(vWorld.xz * 0.35) - 0.5) * 0.35;
  tone = mix(uBackdrop, tone, smoothstep(0.1, 0.6, ragged));
  float haze = 1.0 - exp(-pow(max(reach - 26.0, 0.0) / 120.0, 1.6));
  tone = mix(tone, uBackdrop, haze * 0.85);
  tone = mix(tone, uBackdrop * 0.55 + tone * vec3(0.1, 0.15, 0.2), smoothstep(0.0, 0.55, vAway));
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
}
`;

type TerrainUniforms = Record<string, IUniform>;

function createCloseMaterial(uniforms: TerrainUniforms): ShaderMaterial {
  return new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, defines: { DETAIL: "" } });
}

interface RegionTerrainProps {
  data: RegionData;
  photo: Texture;
  weather: DataTexture;
  rig: Rig;
  /** Suddivisioni di ogni riquadro di base. */
  segments: number;
  /** Riquadri ravvicinati tenuti in memoria. */
  closeTiles: number;
}

export function RegionTerrain({ data, photo, weather, rig, segments, closeTiles }: RegionTerrainProps) {
  const uniforms = useMemo<TerrainUniforms>(
    () => ({
      uPhoto: { value: photo },
      uMask: { value: data.mask },
      uWeather: { value: weather },
      uNoise: noiseUniform,
      uTime: { value: 0 },
      uClouds: { value: 1 },
      uDay: mapDay,
      uBackdrop: backdrop.uniform,
      uHole: patchHole,
      uRelief: mapRelief,
    }),
    [data, photo, weather],
  );
  const { grid, base, material } = useMemo(() => {
    const terrain = createTerrainGrid(data, segments);
    const shared = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
    const group = new Group();
    for (let i = 0; i < TILES * TILES; i++) {
      group.add(new Mesh(baseGeometry(terrain, i % TILES, Math.floor(i / TILES)), shared));
    }
    return { grid: terrain, base: group, material: shared };
  }, [data, segments, uniforms]);

  useEffect(
    () => () => {
      material.dispose();
      for (const child of base.children) {
        (child as Mesh).geometry.dispose();
      }
    },
    [base, material],
  );
  useFrame((_, delta) => {
    uniforms.uTime!.value += delta;
  });

  return (
    <>
      <primitive object={base} />
      <CloseTerrain grid={grid} base={base} uniforms={uniforms} rig={rig} limit={closeTiles} createMaterial={createCloseMaterial} />
    </>
  );
}
