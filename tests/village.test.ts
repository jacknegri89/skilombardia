import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resorts } from "@/data/resorts";
import { clampDistance, clampFocus, createRig } from "@/experience/map/rig";
import { buildLifts, supportsOf } from "@/experience/model/lifts";
import { buildVillage, thinOut, unpackVillage, type House } from "@/experience/model/houses";
import { DEFAULT_INKS } from "@/experience/model/mountainMaterial";

const house = (u: number, v: number): House => ({ u, v, length: 20, width: 10, angle: 0, height: 9 });
const setting = { width: 10, extent: 10_000, rise: 0.001, groundAt: () => 0, elevationAt: () => 1500 };

describe("paesi e impianti dei modelli 3D", () => {
  it("ogni comprensorio ha case e impianti dentro il riquadro", () => {
    for (const { slug } of resorts) {
      const file = `public/sat/${slug}-paese.json`;
      expect(existsSync(file), slug).toBe(true);
      const { houses, lifts } = unpackVillage(JSON.parse(readFileSync(file, "utf8")));
      expect(houses.length, slug).toBeGreaterThan(0);
      for (const { u, v, height, length } of houses) {
        expect(Math.min(u, v) > 0 && Math.max(u, v) < 1 && height > 0 && length > 0, slug).toBe(true);
      }
      expect(lifts.every(({ points, kind }) => points.length > 1 && kind >= 0 && kind < 4), slug).toBe(true);
    }
  });

  it("legge le misure nelle unità giuste", () => {
    const { houses, lifts } = unpackVillage({ houses: [65_535, 0, 205, 98, 90, 85], lifts: [[2, 0, 0, 0, 65_535, 0, 1]] });
    expect(houses[0]).toEqual({ u: 1, v: 0, length: 20.5, width: 9.8, angle: Math.PI / 2, height: 8.5 });
    expect(lifts[0]).toEqual({ kind: 2, points: [{ u: 0, v: 0, pylon: false }, { u: 1, v: 0, pylon: true }] });
  });

  it("dirada le case solo quando sono ingrandite, tenendo le prime", () => {
    const row = [house(0.5, 0.5), house(0.502, 0.5), house(0.6, 0.5)];
    expect(thinOut(row, 10_000, 1.2)).toHaveLength(3);
    expect(thinOut(row, 10_000, 3)).toEqual([row[0], row[2]]);
  });

  it("usa i piloni veri e aggiunge quelli che mancano, tranne alle funivie", () => {
    const ends = [{ u: 0, v: 0, pylon: false }, { u: 0.14, v: 0, pylon: false }];
    expect(supportsOf({ kind: 2, points: ends }, 10_000)).toHaveLength(11);
    expect(supportsOf({ kind: 0, points: ends }, 10_000)).toHaveLength(2);
    const known = [ends[0]!, { u: 0.05, v: 0, pylon: true }, ends[1]!];
    expect(supportsOf({ kind: 2, points: known }, 10_000).map(({ at }) => Math.round(at))).toEqual([0, 500, 1400]);
  });

  it("le luci dei paesi si accendono col buio, e nelle rese a inchiostro chiaro mai", () => {
    const row = Array.from({ length: 30 }, (_, i) => house(0.2 + i * 0.02, 0.5));
    const real = buildVillage(row, setting, 1, "satellite", DEFAULT_INKS);
    const count = real.lights.geometry.getAttribute("position").count;
    expect(count).toBeGreaterThan(10);
    expect(count).toBeLessThan(row.length);
    real.light(1, 450);
    expect(real.lights.visible).toBe(false);
    real.light(0.3, 450);
    expect(real.lights.visible).toBe(true);
    const drawn = buildVillage(row, setting, 1, "carta", DEFAULT_INKS);
    drawn.light(0.3, 450);
    expect(drawn.lights.visible).toBe(false);
  });

  it("le funivie vanno e tornano, gli altri veicoli girano", () => {
    const points = [{ u: 0.4, v: 0.5, pylon: false }, { u: 0.5, v: 0.5, pylon: false }];
    const { cabins, move } = buildLifts([{ kind: 0, points }, { kind: 2, points }], setting, 1, "satellite", DEFAULT_INKS);
    const mid = cabins.geometry.getAttribute("aMid");
    const start = [mid.getX(0), mid.getX(1)];
    const chair = mid.getX(2);
    move(1000 / 9);
    expect(mid.getX(0)).toBeCloseTo(start[1]!, 4);
    expect(mid.getX(1)).toBeCloseTo(start[0]!, 4);
    expect(mid.getX(2)).toBe(chair);
  });
});

describe("camera dentro un comprensorio", () => {
  it("si avvicina di più e resta attorno al centro", () => {
    const rig = createRig();
    expect(clampDistance(rig, 1)).toBe(11);
    rig.anchor = { x: 3, z: 4 };
    expect(clampDistance(rig, 1)).toBeLessThan(4);
    expect(clampDistance(rig, 90)).toBeLessThan(20);
    rig.focus.set(50, 0, -50);
    clampFocus(rig);
    expect([rig.focus.x, rig.focus.z]).toEqual([5, 2]);
  });
});
