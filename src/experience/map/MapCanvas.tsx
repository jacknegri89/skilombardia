"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, BrightnessContrast, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import { MathUtils } from "three";
import { loadPhoto } from "@/experience/shared/photoTexture";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import { Atmosphere } from "./Atmosphere";
import { CameraRig } from "./CameraRig";
import { daylightAt } from "./daylight";
import { Pins } from "./Pins";
import { buildRoute, buildStops, loadRegion } from "./region";
import { mapDay, RegionTerrain } from "./RegionTerrain";
import { ResortPatch } from "./ResortPatch";
import { FOV, type Rig } from "./rig";
import { MapVehicle, RouteLine } from "./RouteLine";
import { Sky } from "./Sky";
import { SlopeWatch } from "./SlopeWatch";
import { buildTrack } from "./trip";
import { createWeatherTexture, writeWeather } from "./weatherGrid";

const SMALL_SCREEN = "(max-width: 47.5rem)";
/** Anche di notte la mappa resta leggibile. */
const NIGHT_FLOOR = 0.3;

/**
 * Soglia di rallentamento relativa allo schermo: su un monitor a 30 Hz, o in desktop remoto,
 * 30 fotogrammi al secondo sono il massimo e non un segnale di difficoltà.
 */
function frameBounds(refreshRate: number): [number, number] {
  return [Math.min(40, Math.max(20, refreshRate * 0.65)), Infinity];
}

/** Risoluzione massima dello schermo: scende un gradino alla volta se i fotogrammi rallentano. */
const SCALES = [2, 1.5, 1] as const;

function lowerScale(current: number): number {
  return SCALES.find((scale) => scale < current) ?? current;
}

interface Quality {
  photo: string;
  segments: number;
  closeTiles: number;
}

function pickQuality(): Quality {
  if (window.matchMedia(SMALL_SCREEN).matches) {
    return { photo: "/mappa/base-telefono.webp", segments: 32, closeTiles: 10 };
  }
  return { photo: "/mappa/base.webp", segments: 64, closeTiles: 24 };
}

/** Segnala il primo fotogramma davvero disegnato: solo allora il caricamento è finito. */
function ReadySignal() {
  const frames = useRef(0);
  const setProgress = useExperience((state) => state.setProgress);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) {
      setProgress(100);
    }
  });
  return null;
}

/** Porta nella scena l'ora scelta: griglia meteo e luce scorrono verso il nuovo valore. */
function useWeather() {
  const texture = useMemo(() => createWeatherTexture(), []);
  const shown = useRef({ hour: -1, data: useMeteo.getState().data });
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    const { data } = useMeteo.getState();
    const { hour, phase } = useExperience.getState();
    let day = 1;
    if (data && phase === "map") {
      day = MathUtils.lerp(NIGHT_FLOOR, 1, daylightAt(data.hours[hour]));
    }
    mapDay.value = MathUtils.damp(mapDay.value, day, 3, delta);
    if (!data) {
      return;
    }
    const last = shown.current;
    if (last.data === data && Math.abs(last.hour - hour) < 0.005) {
      return;
    }
    if (last.data !== data || last.hour < 0) {
      last.hour = hour;
    }
    last.hour = MathUtils.damp(last.hour, hour, 6, delta);
    last.data = data;
    writeWeather(texture, data, last.hour);
  });
  return texture;
}

function Scene({ rig, quality }: { rig: Rig; quality: Quality }) {
  const data = use(loadRegion());
  const photo = use(loadPhoto(quality.photo, 12));
  const weather = useWeather();
  const selected = useExperience((state) => state.selected);
  const setProgress = useExperience((state) => state.setProgress);
  const { stops, route, track } = useMemo(() => {
    const line = buildRoute(data);
    return { stops: buildStops(data), route: line, track: buildTrack(line) };
  }, [data]);

  useEffect(() => setProgress(70), [setProgress]);

  return (
    <>
      <CameraRig rig={rig} stops={stops} track={track} heightAt={data.heightAt} />
      <Sky rig={rig} />
      <RegionTerrain data={data} photo={photo} weather={weather} rig={rig} segments={quality.segments} closeTiles={quality.closeTiles} />
      <ResortPatch data={data} />
      <SlopeWatch rig={rig} />
      {!selected && <RouteLine route={route} />}
      <MapVehicle track={track} data={data} rig={rig} />
      <Atmosphere data={data} weather={weather} rig={rig} />
      <Pins stops={stops} track={track} />
      <ReadySignal />
    </>
  );
}

export default function MapCanvas({ rig }: { rig: Rig }) {
  const [quality] = useState(pickQuality);
  const [rich, setRich] = useState(true);
  const [scale, setScale] = useState<number>(SCALES[0]);
  const setProgress = useExperience((state) => state.setProgress);
  const loadMeteo = useMeteo((state) => state.load);
  const loadOpenings = useOpenings((state) => state.load);

  useEffect(() => {
    void loadMeteo();
    void loadOpenings();
    setProgress(12);
    Promise.all([loadRegion().then(() => setProgress(35)), loadPhoto(quality.photo, 12)]).then(
      () => setProgress(55),
      () => undefined,
    );
  }, [setProgress, loadMeteo, loadOpenings, quality]);

  return (
    <Canvas dpr={[1, scale]} camera={{ fov: FOV, near: 0.5, far: 260 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <PerformanceMonitor bounds={frameBounds} flipflops={3} onDecline={() => setScale(lowerScale)} onFallback={() => setRich(false)}>
        <hemisphereLight args={["#f2f9ff", "#7d8a92", 1.9]} />
        <directionalLight position={[20, 40, 34]} intensity={2.4} color="#fff3df" />
        <Suspense fallback={null}>
          <Scene rig={rig} quality={quality} />
        </Suspense>
        {rich && (
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={0.35} luminanceThreshold={0.92} luminanceSmoothing={0.1} />
            <BrightnessContrast brightness={0} contrast={0.06} />
            <Vignette offset={0.3} darkness={0.5} />
          </EffectComposer>
        )}
      </PerformanceMonitor>
    </Canvas>
  );
}
