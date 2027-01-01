import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import terrains from "@/data/resort-terrain.json";
import { getResort, resorts } from "@/data/resorts";
import type { ResortTerrain } from "@/data/types";
import { createSampler } from "@/experience/shared/heightfield";

/** Il modello altimetrico arrotonda le creste: allo Stelvio mancano 122 m. */
const ELEVATION_TOLERANCE = 130;
const entries = Object.entries(terrains as unknown as Record<string, ResortTerrain>);

describe("rilievi generati", () => {
  it("esiste un rilievo per ogni comprensorio", () => {
    expect(entries.map(([slug]) => slug).sort()).toEqual(resorts.map((resort) => resort.slug).sort());
  });

  it.each(entries)("%s: file completo e discesa coerente con le quote ufficiali", (slug, terrain) => {
    const buffer = readFileSync(join("public", terrain.file));
    expect(buffer.byteLength).toBe(terrain.size ** 2 * 2);

    const [summit, base] = [terrain.path[0]!, terrain.path.at(-1)!];
    const resort = getResort(slug)!;
    expect(Math.abs(summit[2] - resort.max)).toBeLessThan(ELEVATION_TOLERANCE);
    expect(Math.abs(base[2] - resort.min)).toBeLessThan(ELEVATION_TOLERANCE);

    // La traccia segue il terreno vero: ammette contropendenze, ma resta una discesa.
    let lowest = summit[2];
    let climb = 0;
    for (const [, , elevation] of terrain.path) {
      lowest = Math.min(lowest, elevation);
      climb = Math.max(climb, elevation - lowest);
    }
    expect(climb).toBeLessThan((summit[2] - base[2]) / 3);
  });
});

describe("createSampler", () => {
  const sample = createSampler(new Uint16Array([0, 100, 200, 300]), 2, 2);

  it("interpola tra i nodi", () => {
    expect(sample(0, 0)).toBe(0);
    expect(sample(1, 1)).toBe(300);
    expect(sample(0.5, 0.5)).toBe(150);
  });

  it("resta ai bordi fuori dall'intervallo", () => {
    expect(sample(-1, -1)).toBe(0);
    expect(sample(2, 2)).toBe(300);
  });
});
