"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { MathUtils, MeshBasicMaterial, TubeGeometry, type CatmullRomCurve3, type Group, type Texture } from "three";
import { useReducedMotion } from "@/components/ui/useMediaQuery";
import { getResort } from "@/data/resorts";
import { getModel } from "@/data/satellite";
import { buildRun, buildSurface, loadMountain, type Mountain } from "@/experience/model/mountain";
import { Forest } from "@/experience/model/Forest";
import { loadVillage, type Village as VillageData } from "@/experience/model/houses";
import { Village } from "@/experience/model/Village";
import { createMountainMaterial } from "@/experience/model/mountainMaterial";
import { loadWood } from "@/experience/model/trees";
import { loadPhoto } from "@/experience/shared/photoTexture";
import { useExperience } from "@/store/experience";
import { loadSlopes, patchSlopes, slopeMaterials, type SlopeLine } from "./slopes";
import { mapDay, mapRelief, patchHole } from "./RegionTerrain";
import { toWorld, VERTICAL_SCALE, worldPerMeter, type RegionData } from "./region";

const SEGMENTS = 287;
const FEATHER = 0.16;
/** Metri sopra la mappa regionale: evita che le due superfici si intreccino. */
const LIFT = 6;
const NARROW = 760;
/** Dalla mappa un albero in scala sarebbe un pixel: qui è più alto del vero. */
const TREE_SCALE = 1.7;
/** Le case restano basse accanto agli alberi: in altezza seguono metà dell'esagerazione del rilievo. */
const VILLAGE_RISE = VERTICAL_SCALE / 2;
const VILLAGE_SWELL = { houses: 2.8, lifts: 5 };

interface Loaded {
  slug: string;
  mountain: Mountain;
  photo: Texture;
  /** Null quando la maschera non si legge: resta la foto, senza alberi. */
  wood: Texture | null;
  /** Null quando il file non si legge: la mappa resta senza case e piloni. */
  village: VillageData | null;
  /** Null quando il file non si legge: resta la discesa calcolata sul rilievo. */
  lines: SlopeLine[] | null;
}

function edgeWeight(u: number, v: number): number {
  const border = Math.min(u, v, 1 - u, 1 - v);
  return MathUtils.smoothstep(border, 0, FEATHER);
}

function Patch({ slug, mountain, photo, wood, village, lines, data }: Loaded & { data: RegionData }) {
  const group = useRef<Group>(null);
  const still = useReducedMotion();
  // Il bosco spunta a terreno posato e il paese a bosco cresciuto: prepararli insieme fermerebbe la mappa sui telefoni.
  const [settled, setSettled] = useState(false);
  const [wooded, setWooded] = useState(false);
  const parts = useMemo(() => {
    const resort = getResort(slug)!;
    const centre = [(resort.base[0] + resort.top[0]) / 2, (resort.base[1] + resort.top[1]) / 2] as const;
    const [x, z] = toWorld(centre);
    const width = mountain.model.extent * worldPerMeter(centre[0]);
    // Ai bordi il modello scende sulla mappa regionale, così il passaggio non fa gradini.
    const settle = (u: number, v: number, elevation: number) => {
      const region = data.elevationAt(x + (u - 0.5) * width, z + (v - 0.5) * width);
      return MathUtils.lerp(region, elevation, edgeWeight(u, v)) + LIFT;
    };
    const surface = buildSurface(mountain, SEGMENTS, settle);
    const { material, uniforms } = createMountainMaterial(mountain, { now: photo, wood, feather: FEATHER, rim: 0.92, detail: 7 });
    uniforms.uFade.value = 0;
    const run: CatmullRomCurve3 = buildRun(mountain, 0, 160, settle);
    for (const point of run.points) {
      point.set(point.x * width, point.y * VERTICAL_SCALE + 0.03, point.z * width);
    }
    const fade = { value: 0 };
    const slopes = patchSlopes(lines ?? [], { x, z, width }, (u, v) => settle(u, v, mountain.elevationAt(u, v)) * VERTICAL_SCALE);
    const slopePaints = slopeMaterials({ uHole: patchHole, uRelief: mapRelief, uDay: mapDay, uFade: fade }, "PATCH");
    const tube = new TubeGeometry(run, 240, 0.02, 6);
    const line = new MeshBasicMaterial({ color: "#ff5a3c", transparent: true, opacity: 0 });
    const groundAt = (u: number, v: number, elevation: number) => settle(u, v, elevation) * VERTICAL_SCALE;
    return { x, z, width, groundAt, surface, material, uniforms, tube, line, slopes, slopePaints, slopeFade: fade, woodFade: { value: 0 } };
  }, [slug, mountain, photo, wood, lines, data]);

  useEffect(() => {
    patchHole.value.set(parts.x, parts.z, parts.width / 2, 0);
    return () => {
      patchHole.value.w = 0;
      parts.surface.dispose();
      parts.material.dispose();
      parts.tube.dispose();
      parts.line.dispose();
      parts.slopes?.dispose();
      parts.slopePaints.forEach((paint) => paint.dispose());
    };
  }, [parts]);

  useFrame((_, delta) => {
    const fade = parts.uniforms.uFade;
    fade.value = Math.min(1, fade.value + delta * 1.6);
    if (fade.value === 1 && !settled) {
      setSettled(true);
    }
    if (settled) {
      parts.woodFade.value = Math.min(1, parts.woodFade.value + Math.min(delta, 0.05) * 1.4);
      if (parts.woodFade.value === 1 && !wooded) {
        setWooded(true);
      }
    }
    parts.uniforms.uTime.value += delta;
    parts.uniforms.uDay.value = mapDay.value;
    patchHole.value.w = fade.value;
    if (group.current) {
      group.current.scale.y = mapRelief.value;
    }
    parts.slopeFade.value = MathUtils.smoothstep(fade.value, 0.5, 1);
    parts.line.opacity = MathUtils.smoothstep(fade.value, 0.6, 1);
    parts.tube.setDrawRange(0, Math.floor((parts.tube.index?.count ?? 0) * MathUtils.smoothstep(fade.value, 0.5, 1)));
  });

  let trees = 26_000;
  let houses = 6000;
  if (window.innerWidth < NARROW) {
    trees = 9000;
    houses = 2500;
  }

  return (
    <>
      <group ref={group} position={[parts.x, 0, parts.z]}>
        <mesh geometry={parts.surface} material={parts.material} scale={[parts.width, VERTICAL_SCALE, parts.width]} renderOrder={1} />
        {wood && settled && <Forest mountain={mountain} wood={wood} count={trees} dense={4500} tiers={3} width={parts.width} rise={VERTICAL_SCALE * TREE_SCALE} groundAt={parts.groundAt} day={mapDay} fade={parts.woodFade} />}
        {village && wooded && <Village slug={slug} mountain={mountain} village={village} count={houses} swell={VILLAGE_SWELL} width={parts.width} rise={VILLAGE_RISE} groundAt={parts.groundAt} day={mapDay} still={still} />}
        {!parts.slopes && <mesh geometry={parts.tube} material={parts.line} renderOrder={2} />}
      </group>
      {parts.slopes && parts.slopePaints.map((paint, i) => <mesh key={paint.uuid} geometry={parts.slopes!} material={paint} renderOrder={2 + i * 0.1} frustumCulled={false} />)}
    </>
  );
}

/** Rilievo e fotografia a 10 metri del comprensorio scelto, posati sulla mappa regionale. */
export function ResortPatch({ data }: { data: RegionData }) {
  const selected = useExperience((state) => state.selected);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!selected) {
      return;
    }
    let current = true;
    const model = getModel(selected);
    Promise.all([loadMountain(model), loadPhoto(model.now.src), loadWood(selected), loadVillage(selected), loadSlopes().catch(() => null)])
      .then(([mountain, photo, wood, village, lines]) => {
        if (current) {
          setLoaded({ slug: selected, mountain, photo, wood, village, lines });
        }
      })
      .catch((error: unknown) => console.error("Dettaglio del comprensorio non disponibile", error));
    return () => {
      current = false;
    };
  }, [selected]);

  if (!loaded || loaded.slug !== selected) {
    return null;
  }
  return <Patch key={loaded.slug} {...loaded} data={data} />;
}
