import type { ResortModel } from "@/data/types";

export interface RunFacts {
  top: number;
  base: number;
  drop: number;
  lengthKm: number;
  /** Pendenze in percento, lungo la linea tracciata sul rilievo. */
  averageSlope: number;
  maxSlope: number;
  /** Quattro intermedi, dalla cima alla base. */
  splits: { km: number; elevation: number }[];
}

/** Su tratti più corti la pendenza dipenderebbe dal rumore delle quote. */
const SLOPE_WINDOW_M = 240;
const SPLITS = [0.25, 0.5, 0.75, 1];

export function runFacts({ path, extent }: ResortModel): RunFacts {
  const distances = [0];
  path.forEach(([x, y], i) => {
    const previous = path[i - 1];
    if (previous) {
      distances.push(distances[i - 1]! + Math.hypot(x - previous[0], y - previous[1]) * extent);
    }
  });
  const length = distances.at(-1)!;
  const top = path[0]![2];
  const base = path.at(-1)![2];
  let maxSlope = 0;
  let from = 0;
  distances.forEach((distance, to) => {
    while (distance - distances[from + 1]! >= SLOPE_WINDOW_M) {
      from += 1;
    }
    const span = distance - distances[from]!;
    if (span >= SLOPE_WINDOW_M) {
      maxSlope = Math.max(maxSlope, ((path[from]![2] - path[to]![2]) / span) * 100);
    }
  });
  const averageSlope = ((top - base) / length) * 100;
  return {
    top,
    base,
    drop: top - base,
    lengthKm: length / 1000,
    averageSlope: Math.round(averageSlope),
    maxSlope: Math.round(Math.max(maxSlope, averageSlope)),
    splits: SPLITS.map((share) => {
      const index = distances.findIndex((distance) => distance >= length * share - 0.5);
      return { km: distances[index]! / 1000, elevation: path[index]![2] };
    }),
  };
}
