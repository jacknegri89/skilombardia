import { readFile } from "node:fs/promises";
import path from "node:path";
import { createSampler } from "@/experience/shared/heightfield";
import type { ResortTerrain } from "@/data/types";
import { CONTOUR_SIZE, RIDGE_HEIGHT, RIDGE_WIDTH, type ReliefDrawing } from "./reliefFormat";

/* Disegni ricavati dal rilievo reale (.bin) durante la generazione statica: qui non arriva nulla al browser. */

type Sampler = (u: number, v: number) => number;
type Point = readonly [x: number, y: number];

export async function drawRelief(terrain: ResortTerrain, detail = 160): Promise<ReliefDrawing> {
  const sample = await loadSampler(terrain);
  if (!sample) {
    return { ridges: [pathSilhouette(terrain)], contours: "" };
  }
  return { ridges: ridgeLayers(sample, terrain, detail), contours: contourLines(sample, terrain) };
}

export async function drawRidges(terrain: ResortTerrain, detail = 90): Promise<string[]> {
  const sample = await loadSampler(terrain);
  if (!sample) {
    return [pathSilhouette(terrain)];
  }
  return ridgeLayers(sample, terrain, detail);
}

async function loadSampler(terrain: ResortTerrain): Promise<Sampler | null> {
  try {
    const file = await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), "public", terrain.file));
    const cells = terrain.size * terrain.size;
    if (file.byteLength !== cells * 2) {
      return null;
    }
    const data = new Uint16Array(cells);
    for (let index = 0; index < cells; index += 1) {
      data[index] = file.readUInt16LE(index * 2);
    }
    return createSampler(data, terrain.size, terrain.size);
  } catch {
    // Senza il file del rilievo resta il profilo della discesa, che è nei dati.
    return null;
  }
}

const BANDS = [
  { from: 0, to: 0.3, top: 0.04 },
  { from: 0.3, to: 0.55, top: 0.2 },
  { from: 0.55, to: 0.78, top: 0.36 },
  { from: 0.78, to: 1, top: 0.52 },
] as const;

function ridgeLayers(sample: Sampler, terrain: ResortTerrain, detail: number): string[] {
  const range = Math.max(terrain.maxElevation - terrain.minElevation, 1);
  return BANDS.map(({ from, to, top }) => {
    const points: Point[] = [];
    for (let column = 0; column <= detail; column += 1) {
      const u = column / detail;
      let highest = terrain.minElevation;
      for (let row = 0; row <= 24; row += 1) {
        highest = Math.max(highest, sample(u, from + ((to - from) * row) / 24));
      }
      const height = (highest - terrain.minElevation) / range;
      points.push([u * RIDGE_WIDTH, (top + (1 - height) * 0.52) * RIDGE_HEIGHT]);
    }
    return closedSilhouette(points);
  });
}

function pathSilhouette(terrain: ResortTerrain): string {
  const elevations = terrain.path.map(([, , elevation]) => elevation);
  const min = Math.min(...elevations);
  const range = Math.max(Math.max(...elevations) - min, 1);
  const last = Math.max(elevations.length - 1, 1);
  return closedSilhouette(
    elevations.map((elevation, index) => [
      (index / last) * RIDGE_WIDTH,
      (0.12 + (1 - (elevation - min) / range) * 0.7) * RIDGE_HEIGHT,
    ]),
  );
}

function closedSilhouette(points: readonly Point[]): string {
  const line = points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join("L");
  return `M${line}L${RIDGE_WIDTH} ${RIDGE_HEIGHT}L0 ${RIDGE_HEIGHT}Z`;
}

const CONTOUR_GRID = 64;
const CONTOUR_LEVELS = 9;

function contourLines(sample: Sampler, terrain: ResortTerrain): string {
  const grid: number[][] = [];
  for (let row = 0; row <= CONTOUR_GRID; row += 1) {
    const line: number[] = [];
    for (let column = 0; column <= CONTOUR_GRID; column += 1) {
      line.push(sample(column / CONTOUR_GRID, row / CONTOUR_GRID));
    }
    grid.push(line);
  }
  const step = (terrain.maxElevation - terrain.minElevation) / (CONTOUR_LEVELS + 1);
  let result = "";
  for (let level = 1; level <= CONTOUR_LEVELS; level += 1) {
    // Il decimale evita che una quota intera della griglia coincida con il livello.
    result += chain(segmentsAt(grid, terrain.minElevation + step * level + 0.137));
  }
  return result;
}

type Segment = readonly [Point, Point];

/** Marching squares: attraversamenti del livello su ogni cella, uniti a coppie. */
function segmentsAt(grid: readonly number[][], level: number): Segment[] {
  const segments: Segment[] = [];
  const at = (x: number, y: number) => grid[y]?.[x] ?? 0;
  const scale = CONTOUR_SIZE / CONTOUR_GRID;
  for (let y = 0; y < CONTOUR_GRID; y += 1) {
    for (let x = 0; x < CONTOUR_GRID; x += 1) {
      const corners = [
        [x, y, at(x, y)], [x + 1, y, at(x + 1, y)], [x + 1, y + 1, at(x + 1, y + 1)], [x, y + 1, at(x, y + 1)],
      ] as const;
      const crossings: Point[] = [];
      corners.forEach((corner, index) => {
        const next = corners[(index + 1) % 4] ?? corner;
        if (corner[2] > level !== next[2] > level) {
          const t = (level - corner[2]) / (next[2] - corner[2]);
          crossings.push([
            Math.round((corner[0] + (next[0] - corner[0]) * t) * scale),
            Math.round((corner[1] + (next[1] - corner[1]) * t) * scale),
          ]);
        }
      });
      for (let index = 0; index + 1 < crossings.length; index += 2) {
        const start = crossings[index];
        const end = crossings[index + 1];
        if (start && end) {
          segments.push([start, end]);
        }
      }
    }
  }
  return segments;
}

/** Unisce i segmenti contigui per avere poche linee lunghe e un tracciato leggero. */
function chain(segments: readonly Segment[]): string {
  const byPoint = new Map<string, number[]>();
  const key = ([x, y]: Point) => `${x} ${y}`;
  segments.forEach((segment, index) => {
    for (const point of segment) {
      const list = byPoint.get(key(point)) ?? [];
      list.push(index);
      byPoint.set(key(point), list);
    }
  });
  const used = new Set<number>();
  const extend = (from: Point): string[] => {
    const line: string[] = [];
    let current = key(from);
    for (;;) {
      const index = byPoint.get(current)?.find((candidate) => !used.has(candidate));
      const segment = segments[index ?? -1];
      if (index === undefined || !segment) {
        return line;
      }
      used.add(index);
      const ends = [key(segment[0]), key(segment[1])];
      current = ends.find((end) => end !== current) ?? current;
      line.push(current);
    }
  };
  let result = "";
  segments.forEach((segment, index) => {
    if (used.has(index)) {
      return;
    }
    used.add(index);
    const forward = extend(segment[1]);
    const backward = extend(segment[0]).reverse();
    const line = [...backward, key(segment[0]), key(segment[1]), ...forward];
    if (line.length > 5) {
      result += `M${line.join("L")}`;
    }
  });
  return result;
}
