import type { ResortModel } from "@/data/types";

export interface Profile {
  /** Distanza dalla cima (0-1) e altezza nel grafico (0 in alto, 1 in basso). */
  points: [distance: number, drop: number][];
  lengthKm: number;
  ticks: { elevation: number; drop: number }[];
}

const STEPS = [5, 10, 20, 50, 100, 200, 500, 1000];

export function createProfile({ path, extent }: Pick<ResortModel, "path" | "extent">): Profile {
  const elevations = path.map(([, , elevation]) => elevation);
  const min = Math.min(...elevations);
  const max = Math.max(...elevations);
  const range = Math.max(max - min, 1);
  const distances = [0];
  path.forEach(([x, y], index) => {
    const previous = path[index - 1];
    if (previous) {
      distances.push((distances[index - 1] ?? 0) + Math.hypot(x - previous[0], y - previous[1]) * extent);
    }
  });
  const length = Math.max(distances.at(-1) ?? 0, 1);
  const toDrop = (elevation: number) => (max - elevation) / range;

  const step = STEPS.find((candidate) => range / candidate <= 4) ?? 1000;
  const ticks = [];
  for (let elevation = Math.ceil(min / step) * step; elevation <= max; elevation += step) {
    ticks.push({ elevation, drop: toDrop(elevation) });
  }
  return {
    points: elevations.map((elevation, index) => [(distances[index] ?? 0) / length, toDrop(elevation)]),
    lengthKm: length / 1000,
    ticks,
  };
}
