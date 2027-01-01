"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LineSegments,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type DataTexture,
} from "three";
import { useExperience } from "@/store/experience";
import { NOISE, noiseUniform } from "./glsl";
import { VERTICAL_SCALE, WORLD_DEPTH, WORLD_WIDTH, type RegionData } from "./region";
import type { Rig } from "./rig";

const CLOUD_COUNT = 300;
const FLAKES = 5200;
const DROPS = 2600;
const CEILING = 5.4;
const NARROW = 760;

/** Generatore deterministico: il cielo ha lo stesso disegno a ogni visita. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const PLACE = /* glsl */ `
uniform sampler2D uWeather;
vec2 regionUv(vec2 p) { return p / vec2(${WORLD_WIDTH.toFixed(3)}, ${WORLD_DEPTH.toFixed(3)}) + 0.5; }
`;

const CLOUD_VERTEX = /* glsl */ `
attribute vec4 aPlace;
attribute vec2 aSeed;
uniform float uTime;
varying vec2 vUv;
varying float vAlpha;
varying float vStorm;
varying float vSeed;
${PLACE}
void main() {
  vUv = uv;
  vSeed = aSeed.x;
  vec3 centre = aPlace.xyz;
  float span = ${WORLD_WIDTH.toFixed(3)};
  centre.x = mod(centre.x + uTime * (0.12 + aSeed.x * 0.1) + span * 0.5, span) - span * 0.5;
  vec2 place = regionUv(centre.xz);
  vec4 weather = texture2D(uWeather, place);
  float present = smoothstep(aSeed.y * 0.92, aSeed.y * 0.92 + 0.22, weather.r);
  vec2 edge = smoothstep(0.04, 0.16, place) * smoothstep(0.04, 0.16, 1.0 - place);
  vAlpha = present * edge.x * edge.y;
  vStorm = max(weather.g, weather.b);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float size = aPlace.w * (0.7 + 0.5 * present);
  vec3 world = centre + (right * position.x + up * position.y * 0.62) * size;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`;

const CLOUD_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying vec2 vUv;
varying float vAlpha;
varying float vStorm;
varying float vSeed;
${NOISE}
void main() {
  if (vAlpha < 0.01) discard;
  vec2 p = vUv - 0.5;
  float puff = 1.0 - smoothstep(0.08, 0.5, length(p));
  float lumps = fbm(vUv * 5.0 + vSeed * 40.0 + uTime * 0.02);
  float body = smoothstep(0.42, 0.82, puff * 0.7 + (lumps - 0.5) * 1.5 + 0.12) * smoothstep(0.0, 0.35, puff);
  float light = clamp(0.62 + (p.y - p.x * 0.4) * 0.9 + (lumps - 0.5) * 0.7, 0.0, 1.0);
  vec3 shade = mix(vec3(0.5, 0.6, 0.68), vec3(1.0), smoothstep(0.2, 0.75, light));
  shade *= mix(1.0, 0.84, vStorm);
  gl_FragColor = vec4(shade, body * vAlpha * uOpacity);
  #include <colorspace_fragment>
}
`;

const FLAKE_VERTEX = /* glsl */ `
attribute vec3 aSeed;
uniform float uTime;
uniform float uPixelRatio;
varying float vAlpha;
${PLACE}
void main() {
  vec3 p = position;
  float fall = fract(aSeed.x - uTime * (0.055 + aSeed.y * 0.05));
  p.y = mix(position.y, ${CEILING.toFixed(1)}, fall);
  p.x += sin(uTime * 0.7 + aSeed.y * 6.28) * 0.22;
  p.z += cos(uTime * 0.6 + aSeed.z * 6.28) * 0.18;
  float rate = texture2D(uWeather, regionUv(p.xz)).b;
  vAlpha = smoothstep(aSeed.z * 0.85, aSeed.z * 0.85 + 0.15, rate) * smoothstep(0.0, 0.08, fall) * (1.0 - smoothstep(0.86, 1.0, fall));
  vec4 view = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp((70.0 + aSeed.y * 70.0) / -view.z, 1.6, 7.0) * uPixelRatio * step(0.01, vAlpha);
}
`;

const FLAKE_FRAGMENT = /* glsl */ `
varying float vAlpha;
uniform float uOpacity;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(1.0), (1.0 - smoothstep(0.15, 0.5, d)) * vAlpha * uOpacity);
}
`;

const DROP_VERTEX = /* glsl */ `
attribute vec3 aSeed;
attribute float aEnd;
uniform float uTime;
varying float vAlpha;
${PLACE}
void main() {
  vec3 p = position;
  float fall = fract(aSeed.x - uTime * (0.7 + aSeed.y * 0.35));
  float depth = ${CEILING.toFixed(1)} - position.y;
  p.y = position.y + fall * depth + aEnd * 0.34;
  p.x += aEnd * 0.05;
  vec4 weather = texture2D(uWeather, regionUv(p.xz));
  vAlpha = smoothstep(aSeed.z * 0.85, aSeed.z * 0.85 + 0.15, weather.g) * (0.25 + 0.75 * aEnd);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const DROP_FRAGMENT = /* glsl */ `
varying float vAlpha;
uniform float uOpacity;
void main() {
  gl_FragColor = vec4(0.55, 0.8, 1.0, vAlpha * uOpacity);
}
`;

function createMaterial(vertexShader: string, fragmentShader: string, weather: DataTexture): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uWeather: { value: weather },
      uNoise: noiseUniform,
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
    },
  });
}

function buildClouds(weather: DataTexture): Mesh {
  const random = createRandom(21);
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  const places = new Float32Array(CLOUD_COUNT * 4);
  const seeds = new Float32Array(CLOUD_COUNT * 2);
  for (let i = 0; i < CLOUD_COUNT; i++) {
    places.set([(random() - 0.5) * WORLD_WIDTH, CEILING + random() * 1.3, (random() - 0.5) * WORLD_DEPTH, 3.4 + random() * 5], i * 4);
    seeds.set([random(), random()], i * 2);
  }
  geometry.setAttribute("aPlace", new InstancedBufferAttribute(places, 4));
  geometry.setAttribute("aSeed", new InstancedBufferAttribute(seeds, 2));
  geometry.instanceCount = CLOUD_COUNT;
  const mesh = new Mesh(geometry, createMaterial(CLOUD_VERTEX, CLOUD_FRAGMENT, weather));
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

/** Punti sparsi sulla regione, appoggiati al suolo: le particelle partono dalle nuvole e finiscono lì. */
function scatter(data: RegionData, count: number, seed: number) {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const x = (random() - 0.5) * WORLD_WIDTH * 0.9;
    const z = (random() - 0.5) * WORLD_DEPTH * 0.9;
    return { ground: [x, data.elevationAt(x, z) * VERTICAL_SCALE, z], seeds: [random(), random(), random()] };
  });
}

function buildFlakes(data: RegionData, weather: DataTexture): Points {
  const places = scatter(data, FLAKES, 5);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places.flatMap(({ ground }) => ground), 3));
  geometry.setAttribute("aSeed", new Float32BufferAttribute(places.flatMap(({ seeds }) => seeds), 3));
  const points = new Points(geometry, createMaterial(FLAKE_VERTEX, FLAKE_FRAGMENT, weather));
  points.frustumCulled = false;
  points.renderOrder = 6;
  return points;
}

function buildDrops(data: RegionData, weather: DataTexture): LineSegments {
  const places = scatter(data, DROPS, 9);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places.flatMap(({ ground }) => [...ground, ...ground]), 3));
  geometry.setAttribute("aSeed", new Float32BufferAttribute(places.flatMap(({ seeds }) => [...seeds, ...seeds]), 3));
  geometry.setAttribute("aEnd", new Float32BufferAttribute(places.flatMap(() => [0, 1]), 1));
  const lines = new LineSegments(geometry, createMaterial(DROP_VERTEX, DROP_FRAGMENT, weather));
  lines.frustumCulled = false;
  lines.renderOrder = 6;
  return lines;
}

interface AtmosphereProps {
  data: RegionData;
  weather: DataTexture;
  rig: Rig;
}

/** Nuvole, neve e pioggia dove e quanto le prevede il modello meteo. */
export function Atmosphere({ data, weather, rig }: AtmosphereProps) {
  const layer = useExperience((state) => state.layer);
  const selected = useExperience((state) => state.selected);
  const objects = useMemo(() => [buildClouds(weather), buildFlakes(data, weather), buildDrops(data, weather)] as const, [data, weather]);

  useEffect(
    () => () => {
      for (const object of objects) {
        object.geometry.dispose();
        (object.material as ShaderMaterial).dispose();
      }
    },
    [objects],
  );

  useFrame(({ gl, size }, delta) => {
    const ease = 1 - Math.exp(-2.5 * delta);
    // Da vicino le nuvole si aprono, altrimenti coprirebbero la montagna.
    let clouds = 0.2 + 0.5 * Math.min(1, rig.distance / 80);
    if (layer !== "meteo") {
      clouds *= 0.3;
    }
    // Su uno schermo stretto le stesse nuvole coprono più mappa.
    if (size.width < NARROW) {
      clouds *= 0.55;
    }
    if (selected) {
      clouds = 0;
    }
    let falling = 0.95;
    if (layer !== "meteo" && !selected) {
      falling = 0.25;
    }
    objects.forEach((object, i) => {
      const { uTime, uOpacity, uPixelRatio } = (object.material as ShaderMaterial).uniforms;
      let target = falling;
      if (i === 0) {
        target = clouds;
      }
      uTime!.value += delta;
      uOpacity!.value += (target - uOpacity!.value) * ease;
      uPixelRatio!.value = gl.getPixelRatio();
    });
  });

  return objects.map((object) => <primitive key={object.uuid} object={object} />);
}
