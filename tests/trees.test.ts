import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resorts } from "@/data/resorts";
import { getModel } from "@/data/satellite";
import type { Mountain } from "@/experience/model/mountain";
import { buildConifer, plantTrees } from "@/experience/model/trees";

function mountainAt(elevation: number): Mountain {
  return { model: getModel("livigno"), elevationAt: () => elevation } as unknown as Mountain;
}
const everywhere = () => 1;

describe("boschi dei modelli 3D", () => {
  it("ogni comprensorio ha la sua maschera", () => {
    for (const { slug } of resorts) {
      expect(readFileSync(`public/sat/${slug}-bosco.webp`).subarray(8, 12).toString(), slug).toBe("WEBP");
    }
  });

  it("pianta solo nel bosco, sempre allo stesso modo e mai oltre il numero chiesto", () => {
    const west = (u: number) => Number(u < 0.5);
    const trees = plantTrees(mountainAt(1600), west, 3000, 650);
    expect(trees).toHaveLength(3000);
    expect(trees.every(({ u }) => u < 0.5)).toBe(true);
    expect(plantTrees(mountainAt(1600), west, 3000, 650)).toEqual(trees);
    expect(plantTrees(mountainAt(1600), () => 0, 3000, 650)).toEqual([]);
  });

  it("lascia libera la discesa", () => {
    const { path, extent } = getModel("livigno");
    const trees = plantTrees(mountainAt(1600), everywhere, 20_000, 650);
    const onPath = trees.filter(({ u, v }) => path.some(([x, y]) => Math.hypot(x - u, y - v) * extent < 26));
    expect(onPath).toEqual([]);
  });

  it("gli alberi calano verso il limite del bosco e oltre non crescono", () => {
    const tallest = (elevation: number) => Math.max(...plantTrees(mountainAt(elevation), everywhere, 500, 650).map(({ height }) => height));
    expect(tallest(2200)).toBeLessThan(tallest(1500));
    expect(plantTrees(mountainAt(2500), everywhere, 500, 650)).toEqual([]);
  });

  it("un abete resta leggero", () => {
    expect(buildConifer(4).getAttribute("position").count).toBe(120);
    expect(buildConifer(3).getAttribute("position").count).toBe(90);
  });
});
