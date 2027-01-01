import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import detail from "@/data/map-detail.json";
import { distanceKm, resorts } from "@/data/resorts";
import { SLOPE_KINDS } from "@/experience/map/slopeKinds";
import { cutPieces, unpackSlopes } from "@/experience/map/slopes";
import { WORLD_DEPTH, WORLD_WIDTH } from "@/experience/map/region";

const file = JSON.parse(readFileSync("public/mappa/piste.json", "utf8")) as { units: number; source: string; lines: number[][] };

describe("piste e impianti sulla mappa", () => {
  it("riporta la fonte e tipi conosciuti", () => {
    expect(file.source).toContain("OpenStreetMap");
    expect(file.lines.every(([kind]) => SLOPE_KINDS[kind!] !== undefined)).toBe(true);
  });

  it("ogni comprensorio attivo ha almeno una pista e un impianto vicini", () => {
    for (const { slug, base, top } of resorts.filter(({ status }) => status === "attivo")) {
      const near = file.lines.filter(([, lat, lon]) => distanceKm([(base[0] + top[0]) / 2, (base[1] + top[1]) / 2], [lat! / file.units, lon! / file.units]) < 4);
      expect(near.some(([kind]) => kind === 4), slug).toBe(true);
      expect(near.some(([kind]) => kind !== 4), slug).toBe(true);
    }
  });

  it("sta tutta nei riquadri ravvicinati, dove la mappa la disegna", () => {
    const names = new Set(detail.names);
    for (const { points } of unpackSlopes(file)) {
      for (const [x, z] of points) {
        const name = `${Math.floor((x / WORLD_WIDTH + 0.5) * detail.tiles)}-${Math.floor((z / WORLD_DEPTH + 0.5) * detail.tiles)}`;
        expect(names.has(name), name).toBe(true);
      }
    }
  });

  it("taglia le linee senza perdere né ripetere tratti fra due riquadri", () => {
    const line = [{ kind: 1, points: [[-1, 0], [1, 0]] as [number, number][] }];
    const length = (inside: (x: number) => boolean) => cutPieces(line, 0.3, inside).reduce((sum, { from, to }) => sum + to[0] - from[0], 0);
    expect(length((x) => x < 0) + length((x) => x >= 0)).toBeCloseTo(2);
  });
});
