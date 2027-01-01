"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type Group,
  type Mesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Sky } from "@/lib/meteo";

/** Ordine di disegno sopra nuvole e particelle della mappa. */
export const GLYPH_ORDER = 20;

const puff = (radius: number, x: number, y: number, z = 0) => new IcosahedronGeometry(radius, 3).translate(x, y, z);
const CLOUD = mergeGeometries([puff(7.5, -8, 0), puff(10, 1, 4, 1), puff(7, 10, 0.5), puff(6, -1, -2, 4), puff(5.5, 6, -2, 3)]);
const SUN = new SphereGeometry(8.5, 24, 16);
const RAYS = mergeGeometries(
  Array.from({ length: 10 }, (_, i) => new BoxGeometry(1.9, 5.5, 1.4).translate(0, 14.5, 0).rotateZ((i / 10) * Math.PI * 2)),
);
const HALO = new TorusGeometry(11.6, 0.55, 8, 40);
const BAR = new BoxGeometry(26, 2.4, 2.4);

const moonShape = new Shape();
moonShape.absarc(0, 0, 10, 0.75, Math.PI * 2 - 0.75, false);
moonShape.absarc(6.4, 0, 7.6, Math.PI * 2 - 1.15, 1.15, true);
const MOON = new ShapeGeometry(moonShape, 24);

const boltShape = new Shape();
boltShape.moveTo(2, 0);
boltShape.lineTo(-4, -9);
boltShape.lineTo(0, -9);
boltShape.lineTo(-3, -19);
boltShape.lineTo(6, -7);
boltShape.lineTo(1.5, -7);
boltShape.lineTo(5, 0);
const BOLT = new ShapeGeometry(boltShape);

const overlay = { transparent: true } as const;
const cloudWhite = new MeshLambertMaterial({ color: "#ffffff", emissive: "#8fa9b8", emissiveIntensity: 0.35, ...overlay });
const cloudGrey = new MeshLambertMaterial({ color: "#aebdc8", emissive: "#4d6473", emissiveIntensity: 0.4, ...overlay });
const sunMaterial = new MeshBasicMaterial({ color: "#ffc23d", ...overlay });
const rayMaterial = new MeshBasicMaterial({ color: "#ffdf8a", ...overlay });
const moonMaterial = new MeshBasicMaterial({ color: "#fff1c9", ...overlay });
const boltMaterial = new MeshBasicMaterial({ color: "#ffd84d", ...overlay });
const fogMaterial = new MeshBasicMaterial({ color: "#e3edf1", ...overlay, opacity: 0.85 });

const FALL_VERTEX = /* glsl */ `
attribute vec3 aSeed;
attribute float aEnd;
uniform float uTime;
uniform float uPixelRatio;
uniform float uSpeed;
varying float vAlpha;
void main() {
  float fall = fract(aSeed.x + uTime * uSpeed * (0.8 + aSeed.y * 0.5));
  vec3 p = position;
  p.y = -6.0 - fall * 21.0 + aEnd * 6.0;
  p.x += aEnd * 1.4 + sin(uTime * 2.0 + aSeed.z * 6.28) * 1.6 * (1.0 - step(1.0, uSpeed));
  vAlpha = smoothstep(0.0, 0.12, fall) * (1.0 - smoothstep(0.75, 1.0, fall));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (3.4 + aSeed.y * 2.2) * uPixelRatio;
}
`;
const FLAKE_FRAGMENT = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(1.0, 1.0, 1.0, (1.0 - smoothstep(0.2, 0.5, d)) * vAlpha);
}
`;
const DROP_FRAGMENT = /* glsl */ `
varying float vAlpha;
void main() { gl_FragColor = vec4(0.45, 0.8, 1.0, vAlpha); }
`;

const time = { value: 0 };
const pixelRatio = { value: 1 };

function fallMaterial(fragmentShader: string, speed: number, additive: boolean) {
  const material = new ShaderMaterial({
    vertexShader: FALL_VERTEX,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTime: time, uPixelRatio: pixelRatio, uSpeed: { value: speed } },
  });
  if (additive) {
    material.blending = AdditiveBlending;
  }
  return material;
}
const flakeMaterial = fallMaterial(FLAKE_FRAGMENT, 0.42, false);
const dropMaterial = fallMaterial(DROP_FRAGMENT, 1.5, true);

function fallGeometry(count: number, ends: number[]): BufferGeometry {
  const positions: number[] = [];
  const seeds: number[] = [];
  const tips: number[] = [];
  for (let i = 0; i < count; i++) {
    const x = ((i * 0.618) % 1) * 24 - 12;
    const seed = [(i * 0.377) % 1, (i * 0.731) % 1, (i * 0.213) % 1];
    for (const end of ends) {
      positions.push(x, 0, 2);
      seeds.push(...seed);
      tips.push(end);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new Float32BufferAttribute(seeds, 3));
  geometry.setAttribute("aEnd", new Float32BufferAttribute(tips, 1));
  return geometry;
}
const FLAKES = fallGeometry(13, [0]);
const DROPS = fallGeometry(10, [0, 1]);

/** Un solo orologio per tutte le icone. */
export function GlyphClock() {
  useFrame(({ gl }, delta) => {
    time.value += delta;
    pixelRatio.value = gl.getPixelRatio();
  });
  return null;
}

function SunDisc({ night, offset }: { night: boolean; offset: [number, number] }) {
  const rays = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (rays.current) {
      rays.current.rotation.z -= delta * 0.6;
      rays.current.scale.setScalar(1 + Math.sin(time.value * 2.4) * 0.06);
    }
  });
  if (night) {
    return <mesh geometry={MOON} material={moonMaterial} position={[offset[0], offset[1], 0]} rotation-z={0.5} renderOrder={GLYPH_ORDER} />;
  }
  return (
    <group position={[offset[0], offset[1], -6]}>
      <mesh geometry={SUN} material={sunMaterial} renderOrder={GLYPH_ORDER} />
      <mesh ref={rays} geometry={RAYS} material={rayMaterial} renderOrder={GLYPH_ORDER} />
      <mesh geometry={HALO} material={rayMaterial} renderOrder={GLYPH_ORDER} />
    </group>
  );
}

function Fog() {
  const bars = useRef<Group>(null);
  useFrame(() => {
    bars.current?.children.forEach((bar, i) => {
      bar.position.x = Math.sin(time.value * 0.9 + i * 1.7) * 5;
    });
  });
  return (
    <group ref={bars}>
      {[6, 0, -6].map((y) => <mesh key={y} geometry={BAR} material={fogMaterial} position-y={y} renderOrder={GLYPH_ORDER} />)}
    </group>
  );
}

/** Meteo in miniatura, disegnato in unità che valgono un pixel sullo schermo. `phase` sfasa il movimento fra un'icona e l'altra. */
export function WeatherGlyph({ sky, night, phase }: { sky: Sky; night: boolean; phase: number }) {
  const cloud = useRef<Mesh>(null);
  const bolt = useRef<Mesh>(null);
  const wet = sky === "neve" || sky === "pioggia" || sky === "temporale";
  let cloudMaterial = cloudWhite;
  if (sky === "pioggia" || sky === "temporale") {
    cloudMaterial = cloudGrey;
  }

  useFrame(() => {
    if (cloud.current) {
      cloud.current.position.x = Math.sin(time.value * 0.8 + phase) * 1.6;
    }
    if (bolt.current) {
      const beat = (time.value + phase) % 2.6;
      bolt.current.visible = beat < 0.12 || (beat > 0.22 && beat < 0.5);
    }
  });

  if (sky === "nebbia") {
    return <Fog />;
  }
  return (
    <group>
      {sky === "sereno" && <SunDisc night={night} offset={[0, 0]} />}
      {sky === "poco-nuvoloso" && <SunDisc night={night} offset={[-7, 7]} />}
      {sky !== "sereno" && <mesh ref={cloud} geometry={CLOUD} material={cloudMaterial} renderOrder={GLYPH_ORDER} />}
      {sky === "neve" && <points geometry={FLAKES} material={flakeMaterial} renderOrder={GLYPH_ORDER} frustumCulled={false} />}
      {wet && sky !== "neve" && <lineSegments geometry={DROPS} material={dropMaterial} renderOrder={GLYPH_ORDER} frustumCulled={false} />}
      {sky === "temporale" && <mesh ref={bolt} geometry={BOLT} material={boltMaterial} position={[0, -5, 8]} renderOrder={GLYPH_ORDER} />}
    </group>
  );
}
