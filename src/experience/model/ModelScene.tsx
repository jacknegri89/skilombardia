"use client";

import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BackSide, BufferAttribute, BufferGeometry, Color, MathUtils, MeshBasicMaterial, PerspectiveCamera, ShaderMaterial, TubeGeometry, Vector3,
  type CatmullRomCurve3, type Mesh, type Texture,
} from "three";
import { daylightAt } from "@/experience/map/daylight";
import { formatNumber } from "@/lib/format";
import { skyOf } from "@/lib/meteo";
import { useMeteo } from "@/store/meteo";
import { Forest } from "./Forest";
import type { Village as VillageData } from "./houses";
import { Village } from "./Village";
import { flightPose, flightWeight, restLevel, runAt, sceneHeight, SLAB, verticalScale, type Pose } from "./flight";
import { buildRun, buildSkirt, buildSurface, type Mountain } from "./mountain";
import { createMountainMaterial, type Inks, type Look } from "./mountainMaterial";

/** "orbita": gira e si trascina. "volo": segue lo scorrimento lungo la pista. "sfera": dentro una palla di neve. */
export type View = "orbita" | "volo" | "sfera";

/** Valori scritti dal DOM e letti a ogni fotogramma, senza passare da React. */
export interface ModelControls {
  yaw: number;
  pitch: number;
  /** 1 mostra tutta la foto recente, 0 tutta quella di novembre. */
  split: number;
  /** Scorrimento 0-1, solo per il volo. */
  progress: number;
  /** Energia della nevicata nella sfera: sale quando la si agita. */
  shake: number;
  dragging: boolean;
}

export interface ModelSceneProps {
  slug: string;
  mountain: Mountain;
  now: Texture;
  before: Texture | null;
  /** Dove crescono gli alberi: c'è solo nella resa satellitare. */
  wood: Texture | null;
  /** Case e impianti; null se il file non si legge. */
  village: VillageData | null;
  view: View;
  look: Look;
  inks: Inks;
  controls: RefObject<ModelControls>;
  small: boolean;
  still: boolean;
  /** Riceve la quota dello sciatore durante il volo. */
  readout?: RefObject<HTMLElement | null>;
}

const SURFACE_LIFT = 26;
const SPHERE_RADIUS = 0.36;
const GLASS_RADIUS = SLAB * SPHERE_RADIUS * 1.22;
const ORBIT_SPEED = 0.07;
const NIGHT_FLOOR = 0.42;
/** A misura vera, dalla camera del volo, una casa è pochi pixel e un palo nessuno. */
const VILLAGE_SWELL = { houses: 1.25, lifts: 1.7 };

const SKIRT_VERTEX = /* glsl */ `
attribute float aDepth;
varying float vDepth;
varying vec3 vPoint;
void main() {
  vDepth = aDepth;
  vPoint = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKIRT_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uBottom;
varying float vDepth;
varying vec3 vPoint;
void main() {
  float bed = vDepth + sin(vPoint.x * 21.0 + vPoint.z * 17.0) * 22.0 + sin(vPoint.x * 53.0 - vPoint.z * 41.0) * 9.0;
  float layer = smoothstep(0.42, 0.5, abs(fract(bed / 210.0) - 0.5));
  vec3 tone = mix(uTop, uBottom, smoothstep(0.0, 1500.0, vDepth));
  tone *= 1.0 - layer * 0.16;
  tone = mix(vec3(0.9, 0.95, 0.98), tone, smoothstep(12.0, 34.0, vDepth));
  gl_FragColor = vec4(tone, 1.0);
  #include <colorspace_fragment>
}
`;

function Slab({ mountain, inks, look, round }: { mountain: Mountain; inks: Inks; look: Look; round: number }) {
  const parts = useMemo(() => {
    const { min, max } = mountain.model;
    const geometry = buildSkirt(mountain, 96, min - (max - min) * 0.12, round);
    const top = new Color(inks.tint);
    const bottom = new Color(inks.ink);
    if (look === "satellite") {
      top.set("#5d5348");
      bottom.set("#1d2024");
    }
    const material = new ShaderMaterial({
      vertexShader: SKIRT_VERTEX,
      fragmentShader: SKIRT_FRAGMENT,
      uniforms: { uTop: { value: top }, uBottom: { value: bottom } },
      side: 2,
    });
    return { geometry, material };
  }, [mountain, inks, look, round]);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );
  return <mesh geometry={parts.geometry} material={parts.material} />;
}

const FLAKE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform float uSpan;
uniform float uShake;
attribute vec3 aSeed;
varying float vAlpha;
void main() {
  float fall = fract(aSeed.y - uTime * (0.035 + aSeed.x * 0.03));
  vec3 p = position;
  p.y = (fall - 0.5) * uSpan;
  float swirl = uTime * (0.4 + aSeed.z * 0.5) + aSeed.x * 40.0;
  p.xz += vec2(sin(swirl), cos(swirl * 0.8)) * (0.14 + uShake * 0.9);
  vAlpha = smoothstep(0.0, 0.12, fall) * (1.0 - smoothstep(0.88, 1.0, fall));
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp(uScale * (0.5 + aSeed.z) / -view.z, 1.0, 14.0);
}
`;

const FLAKE_FRAGMENT = /* glsl */ `
uniform float uAlpha;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.97, 0.99, 1.0), (1.0 - smoothstep(0.18, 0.5, d)) * vAlpha * uAlpha);
}
`;

function Flakes({ count, radius, span, level, controls, always, slug }: { count: number; radius: number; span: number; level: number; controls: RefObject<ModelControls>; always: boolean; slug: string }) {
  const parts = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399963;
      const distance = Math.sqrt((i + 0.5) / count) * radius;
      positions.set([Math.cos(angle) * distance, 0, Math.sin(angle) * distance], i * 3);
      seeds.set([(i * 0.754877) % 1, (i * 0.569841) % 1, (i * 0.618034) % 1], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new BufferAttribute(seeds, 3));
    const uniforms = { uTime: { value: 0 }, uScale: { value: 90 }, uSpan: { value: span }, uShake: { value: 0 }, uAlpha: { value: 0 } };
    const material = new ShaderMaterial({ vertexShader: FLAKE_VERTEX, fragmentShader: FLAKE_FRAGMENT, uniforms, transparent: true, depthWrite: false });
    return { geometry, material, uniforms };
  }, [count, radius, span]);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );
  useFrame(({ gl }, delta) => {
    const { uTime, uAlpha, uShake, uScale } = parts.uniforms;
    const code = useMeteo.getState().data?.resorts[slug]?.top.code[0];
    let wanted = 0;
    if (always || (code !== undefined && skyOf(code) === "neve")) {
      wanted = 0.9;
    }
    controls.current.shake = MathUtils.damp(controls.current.shake, 0, 0.7, delta);
    uShake.value = controls.current.shake;
    uTime.value += delta * (1 + controls.current.shake * 5);
    uAlpha.value = MathUtils.damp(uAlpha.value, wanted, 2, delta);
    uScale.value = gl.domElement.height * 0.07;
  });
  return <points position={[0, level, 0]} geometry={parts.geometry} material={parts.material} frustumCulled={false} renderOrder={4} />;
}

const GLASS_VERTEX = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vEye;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vNormalView = normalize(normalMatrix * normal);
  vEye = normalize(-view.xyz);
  gl_Position = projectionMatrix * view;
}
`;

const GLASS_FRAGMENT = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vEye;
void main() {
  float facing = abs(dot(normalize(vNormalView), normalize(vEye)));
  float rim = pow(1.0 - facing, 2.6);
  vec3 n = normalize(vNormalView);
  float window = smoothstep(0.86, 0.94, dot(n, normalize(vec3(-0.55, 0.62, 0.55))));
  float bounce = smoothstep(0.93, 0.985, dot(n, normalize(vec3(0.62, -0.35, 0.68))));
  float alpha = rim * 0.75 + window * 0.42 + bounce * 0.2 + 0.03;
  gl_FragColor = vec4(mix(vec3(0.72, 0.87, 0.95), vec3(1.0), window + rim * 0.5), alpha);
}
`;

function globeCentre(floor: number): number {
  return floor + Math.sqrt(GLASS_RADIUS ** 2 - (SLAB * SPHERE_RADIUS) ** 2);
}

function SnowGlobe({ floor, inks }: { floor: number; inks: Inks }) {
  const glass = useMemo(() => new ShaderMaterial({ vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, transparent: true, depthWrite: false }), []);
  const back = useMemo(() => new MeshBasicMaterial({ color: "#a9d3e6", transparent: true, opacity: 0.32, side: BackSide, depthWrite: false }), []);
  useEffect(
    () => () => {
      glass.dispose();
      back.dispose();
    },
    [glass, back],
  );
  const slab = SLAB * SPHERE_RADIUS;
  const centre = globeCentre(floor);
  return (
    <group>
      <mesh position={[0, centre, 0]} material={back} renderOrder={-1}>
        <sphereGeometry args={[GLASS_RADIUS * 0.995, 64, 40]} />
      </mesh>
      <mesh position={[0, centre, 0]} material={glass} renderOrder={6}>
        <sphereGeometry args={[GLASS_RADIUS, 96, 64]} />
      </mesh>
      <mesh position={[0, floor - 0.12, 0]}>
        <cylinderGeometry args={[slab * 1.06, slab * 1.12, 0.3, 96]} />
        <meshStandardMaterial color={inks.paper} roughness={0.5} />
      </mesh>
      <mesh position={[0, floor - 0.85, 0]}>
        <cylinderGeometry args={[slab * 1.1, slab * 1.3, 1.2, 96]} />
        <meshStandardMaterial color={inks.accent} roughness={0.42} />
      </mesh>
      <mesh position={[0, floor - 1.5, 0]}>
        <cylinderGeometry args={[slab * 1.34, slab * 1.36, 0.16, 96]} />
        <meshStandardMaterial color={inks.ink} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Run({ run, color, thickness, view, controls }: { run: CatmullRomCurve3; color: string; thickness: number; view: View; controls: RefObject<ModelControls> }) {
  const geometry = useMemo(() => new TubeGeometry(run, 700, thickness, 8), [run, thickness]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const skier = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!skier.current) {
      return;
    }
    let at = (clock.elapsedTime * 0.06) % 1;
    if (view === "volo") {
      at = runAt(controls.current.progress);
    }
    run.getPointAt(at, skier.current.position);
    // Poggiata sulla traccia, non infilata dentro.
    skier.current.position.y += thickness * 2.6;
  });
  return (
    <>
      <mesh geometry={geometry} renderOrder={2}>
        <meshBasicMaterial color={color} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-60} />
      </mesh>
      <mesh ref={skier} renderOrder={3}>
        <sphereGeometry args={[thickness * 1.9, 24, 16]} />
        {/* Sta sopra la traccia: la profondità anticipata evita che si taglino a vicenda. */}
        <meshBasicMaterial color="#ffffff" polygonOffset polygonOffsetFactor={-40} polygonOffsetUnits={-400} />
      </mesh>
    </>
  );
}

function CameraMan({ mountain, run, view, controls, still, readout }: Pick<ModelSceneProps, "mountain" | "view" | "controls" | "still" | "readout"> & { run: CatmullRomCurve3 }) {
  const camera = useThree((state) => state.camera);
  const shown = useRef({ yaw: controls.current.yaw, pitch: controls.current.pitch, progress: 0 });
  const poses = useRef<Record<"orbit" | "flight", Pose>>({
    orbit: { position: new Vector3(), target: new Vector3() },
    flight: { position: new Vector3(), target: new Vector3() },
  });

  useFrame(({ size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const wanted = controls.current;
    if (!still && !wanted.dragging) {
      wanted.yaw += ORBIT_SPEED * dt;
    }
    const state = shown.current;
    state.yaw = MathUtils.damp(state.yaw, wanted.yaw, 7, dt);
    state.pitch = MathUtils.damp(state.pitch, wanted.pitch, 7, dt);
    state.progress = MathUtils.damp(state.progress, wanted.progress, 5, dt);
    const { orbit, flight } = poses.current;

    const aspect = size.width / size.height;
    const half = Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2));
    let reach = Math.max(7.6 / (half * aspect), 4.1 / half);
    let lift = -0.35;
    if (view === "sfera") {
      reach = Math.max(5.7 / (half * aspect), 6 / half);
      lift = 0.42;
    }
    orbit.target.set(0, lift, 0);
    orbit.position.set(
      Math.sin(state.yaw) * Math.cos(state.pitch) * reach,
      lift + Math.sin(state.pitch) * reach,
      Math.cos(state.yaw) * Math.cos(state.pitch) * reach,
    );
    if (view === "volo") {
      const at = runAt(state.progress);
      flightPose(mountain, run, at, flight);
      const weight = flightWeight(state.progress);
      orbit.position.lerp(flight.position, weight);
      orbit.target.lerp(flight.target, weight);
      if (readout?.current) {
        const { path } = mountain.model;
        const index = Math.min(path.length - 1, Math.round(at * (path.length - 1)));
        readout.current.textContent = formatNumber(path[index]![2]);
      }
    }
    camera.position.copy(orbit.position);
    camera.lookAt(orbit.target);
  });
  return null;
}

export function ModelScene({ slug, mountain, now, before, wood, village, view, look, inks, controls, small, still, readout }: ModelSceneProps) {
  const { min, max } = mountain.model;
  const floor = sceneHeight(mountain, min - (max - min) * 0.12);
  let round = 0;
  let snowfall = { radius: SLAB * 0.62, span: 6, level: 0.6 };
  if (view === "sfera") {
    round = SPHERE_RADIUS;
    snowfall = { radius: SLAB * SPHERE_RADIUS * 0.86, span: GLASS_RADIUS * 1.2, level: globeCentre(floor) };
  }
  const scale = verticalScale(mountain);
  const rest = restLevel(mountain);
  let segments = 287;
  let trees = 32_000;
  let tiers = 4;
  let houses = 6000;
  let flakes = 900;
  if (small) {
    segments = 191;
    trees = 11_000;
    tiers = 3;
    houses = 2500;
    flakes = 420;
  }

  const parts = useMemo(() => {
    const surface = buildSurface(mountain, segments);
    const { material, uniforms } = createMountainMaterial(mountain, { now, before: before ?? now, wood, detail: 9, look, inks, round });
    uniforms.uClouds.value = Number(look === "satellite") * 0.7;
    const run = buildRun(mountain, SURFACE_LIFT, 260);
    for (const point of run.points) {
      point.set(point.x * SLAB, (point.y - rest) * scale, point.z * SLAB);
    }
    run.updateArcLengths();
    return { surface, material, uniforms, run };
  }, [mountain, now, before, wood, segments, look, inks, round, rest, scale]);

  useEffect(
    () => () => {
      parts.surface.dispose();
      parts.material.dispose();
    },
    [parts],
  );

  useFrame((_, delta) => {
    parts.uniforms.uTime.value += delta;
    parts.uniforms.uSplit.value = MathUtils.damp(parts.uniforms.uSplit.value, controls.current.split, 9, delta);
    const hours = useMeteo.getState().data?.hours;
    if (hours && look === "satellite") {
      parts.uniforms.uDay.value = MathUtils.lerp(NIGHT_FLOOR, 1, daylightAt(hours[0]));
    }
  });

  const groundAt = useCallback((_u: number, _v: number, elevation: number) => (elevation - rest) * scale, [rest, scale]);

  let runColor = "#ff4a2f";
  let thickness = 0.034;
  if (look === "notte") {
    runColor = inks.accent;
  }
  if (look === "carta") {
    runColor = "#d5301b";
  }
  if (view === "volo") {
    thickness = 0.014;
  }
  return (
    <>
      <hemisphereLight args={["#eaf5ff", "#46505a", 1.7]} />
      <directionalLight position={[6, 9, 9]} intensity={2.2} color="#fff2dc" />
      <CameraMan mountain={mountain} run={parts.run} view={view} controls={controls} still={still} readout={readout} />
      <group scale={[SLAB, scale, SLAB]} position={[0, -rest * scale, 0]}>
        <mesh geometry={parts.surface} material={parts.material} />
        <Slab mountain={mountain} inks={inks} look={look} round={round} />
      </group>
      {wood && view !== "sfera" && <Forest mountain={mountain} wood={wood} count={trees} dense={650} tiers={tiers} width={SLAB} rise={scale} groundAt={groundAt} day={parts.uniforms.uDay} />}
      {village && <Village slug={slug} mountain={mountain} village={village} count={houses} swell={VILLAGE_SWELL} width={SLAB} rise={scale} groundAt={groundAt} day={parts.uniforms.uDay} look={look} inks={inks} round={round} still={still} />}
      <Run run={parts.run} color={runColor} thickness={thickness} view={view} controls={controls} />
      {view === "orbita" && <EndLabels run={parts.run} mountain={mountain} />}
      {view === "sfera" && <SnowGlobe floor={floor} inks={inks} />}
      <Flakes
        slug={slug}
        count={flakes}
        {...snowfall}
        controls={controls}
        always={view === "sfera"}
      />
    </>
  );
}

/** Sotto questa distanza in pixel le due quote si coprirebbero. */
const LABEL_GAP = { x: 84, y: 34 };

function EndLabels({ run, mountain }: { run: CatmullRomCurve3; mountain: Mountain }) {
  const spans = useRef<(HTMLSpanElement | null)[]>([]);
  const points = useRef([new Vector3(), new Vector3()]);
  const { path } = mountain.model;
  const ends = [
    { key: "cima", at: run.getPointAt(0), elevation: path[0]![2] },
    { key: "base", at: run.getPointAt(1), elevation: path.at(-1)![2] },
  ];

  // Quando dall'angolo attuale cima e base si toccano, la più bassa sullo schermo scende sotto il suo punto.
  useFrame(({ camera, size }) => {
    const [first, second] = points.current.map((point, i) => {
      const { at } = ends[i]!;
      point.set(at.x, at.y + 0.12, at.z).project(camera);
      return { x: (point.x * size.width) / 2, y: (-point.y * size.height) / 2 };
    });
    const close = Math.abs(first!.x - second!.x) < LABEL_GAP.x && Math.abs(first!.y - second!.y) < LABEL_GAP.y;
    let lower = 0;
    if (second!.y >= first!.y) {
      lower = 1;
    }
    spans.current.forEach((span, i) => {
      span?.toggleAttribute("data-sotto", close && i === lower);
    });
  });

  return (
    <>
      {ends.map(({ key, at, elevation }, i) => (
        <Html key={key} position={[at.x, at.y + 0.12, at.z]} zIndexRange={[3, 0]} className="model-label">
          <span ref={(node) => { spans.current[i] = node; }}>{formatNumber(elevation)} m</span>
        </Html>
      ))}
    </>
  );
}
