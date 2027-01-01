import { CanvasTexture, CatmullRomCurve3, Vector3, type Texture } from "three";
import meta from "@/data/region-terrain.json";
import { mainResorts, resorts } from "@/data/resorts";
import type { LatLon, Resort } from "@/data/types";
import { loadHeightfield, type Heightfield } from "@/experience/shared/heightfield";

export const [WORLD_WIDTH, WORLD_DEPTH] = meta.world as [number, number];
const [GRID_WIDTH, GRID_HEIGHT] = meta.grid as [number, number];
const { west, east, south, north } = meta.bounds;

/** Unità mondo per metro. In scala reale sarebbe 0.00042: il rilievo è esagerato circa 2,6 volte. */
export const VERTICAL_SCALE = 0.0011;

export const MILANO: LatLon = [45.464, 9.19];

const mercator = (lat: number) => Math.asinh(Math.tan((lat * Math.PI) / 180));

export function toUv([lat, lon]: LatLon): [u: number, v: number] {
  return [(lon - west) / (east - west), (mercator(north) - mercator(lat)) / (mercator(north) - mercator(south))];
}

export function toWorld(point: LatLon): [x: number, z: number] {
  const [u, v] = toUv(point);
  return [(u - 0.5) * WORLD_WIDTH, (v - 0.5) * WORLD_DEPTH];
}

/** Unità mondo per metro in pianta, alla latitudine data (la mappa è in Mercatore). */
export function worldPerMeter(lat: number): number {
  const metersPerDegree = (40075016.686 / 360) * Math.cos((lat * Math.PI) / 180);
  return WORLD_WIDTH / ((east - west) * metersPerDegree);
}

export interface RegionData {
  field: Heightfield;
  /** Quota della superficie in unità mondo. */
  heightAt: (x: number, z: number) => number;
  /** Quota in metri. */
  elevationAt: (x: number, z: number) => number;
  /** Copertura 0-1 di regione e laghi. */
  maskAt: (x: number, z: number) => { land: number; lake: number };
  mask: Texture;
}

const MASK_SAMPLE = 768;

let region: Promise<RegionData> | null = null;

export function loadRegion(): Promise<RegionData> {
  if (!region) {
    region = buildRegion();
    region.catch(() => {
      region = null;
    });
  }
  return region;
}

async function loadMask(): Promise<ImageBitmap> {
  const response = await fetch("/terrain/region-mask.png");
  if (!response.ok) {
    throw new Error(`Maschera della regione non disponibile (HTTP ${response.status})`);
  }
  return createImageBitmap(await response.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

async function buildRegion(): Promise<RegionData> {
  const [field, bitmap] = await Promise.all([loadHeightfield("/terrain/region.bin", GRID_WIDTH, GRID_HEIGHT), loadMask()]);

  const canvas = document.createElement("canvas");
  canvas.width = MASK_SAMPLE;
  canvas.height = Math.round((MASK_SAMPLE * bitmap.height) / bitmap.width);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("Canvas 2D non disponibile");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;

  const full = document.createElement("canvas");
  full.width = bitmap.width;
  full.height = bitmap.height;
  full.getContext("2d")?.drawImage(bitmap, 0, 0);
  const mask = new CanvasTexture(full);
  mask.flipY = false;
  mask.anisotropy = 4;

  const elevationAt = (x: number, z: number) => field.sample(x / WORLD_WIDTH + 0.5, z / WORLD_DEPTH + 0.5);
  return {
    field,
    elevationAt,
    heightAt: (x, z) => elevationAt(x, z) * VERTICAL_SCALE,
    maskAt: (x, z) => {
      const px = Math.floor((x / WORLD_WIDTH + 0.5) * canvas.width);
      const py = Math.floor((z / WORLD_DEPTH + 0.5) * canvas.height);
      if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) {
        return { land: 0, lake: 0 };
      }
      const index = (py * canvas.width + px) * 4;
      return { land: (pixels[index] ?? 0) / 255, lake: (pixels[index + 2] ?? 0) / 255 };
    },
    mask,
  };
}

export interface Stop {
  resort: Resort;
  /** Numero sul palo: 1-12 per le tappe della linea, null per le deviazioni. */
  number: number | null;
  position: Vector3;
  /** Metà del versante sciabile: qui guarda la camera quando la tappa è scelta. */
  centre: Vector3;
}

export function buildStops(data: RegionData): Stop[] {
  return resorts.map((resort, index) => {
    const [x, z] = toWorld(resort.base);
    let number: number | null = null;
    if (resort.kind === "main") {
      number = index + 1;
    }
    const [topX, topZ] = toWorld(resort.top);
    const position = new Vector3(x, data.heightAt(x, z), z);
    const centre = new Vector3(topX, data.heightAt(topX, topZ), topZ).lerp(position, 0.5);
    return { resort, number, position, centre };
  });
}

const ROUTE_SAMPLES = 420;
const ROUTE_CLEARANCE = 0.16;

/** Linea Milano - 12 tappe, appoggiata al rilievo senza attraversarlo. */
export function buildRoute(data: RegionData): CatmullRomCurve3 {
  const anchors = [MILANO, ...mainResorts.map((resort) => resort.base)].map((point) => {
    const [x, z] = toWorld(point);
    return new Vector3(x, 0, z);
  });
  const flat = new CatmullRomCurve3(anchors, false, "centripetal").getSpacedPoints(ROUTE_SAMPLES);
  let heights = flat.map((point) => data.heightAt(point.x, point.z));
  for (let pass = 0; pass < 5; pass++) {
    heights = heights.map((value, i) => {
      const a = heights[i - 1] ?? value;
      const b = heights[i + 1] ?? value;
      return Math.max(data.heightAt(flat[i]!.x, flat[i]!.z), (a + value * 2 + b) / 4);
    });
  }
  const points = flat.map((point, i) => point.setY(heights[i]! + ROUTE_CLEARANCE));
  return new CatmullRomCurve3(points, false, "centripetal");
}
