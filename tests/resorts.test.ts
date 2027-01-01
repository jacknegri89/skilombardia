import { describe, expect, it } from "vitest";
import { detourResorts, distanceKm, getNearby, getNeighbours, getResort, mainResorts, resorts } from "@/data/resorts";

describe("elenco dei comprensori", () => {
  it("contiene 12 tappe e 23 deviazioni con slug unici", () => {
    expect(mainResorts).toHaveLength(12);
    expect(detourResorts).toHaveLength(23);
    expect(new Set(resorts.map((resort) => resort.slug)).size).toBe(35);
  });

  it.each(resorts.map((resort) => [resort.slug, resort] as const))("%s ha dati coerenti", (_slug, resort) => {
    expect(resort.max).toBeGreaterThan(resort.min);
    expect(resort.lifts).toBeGreaterThan(0);
    for (const [lat, lon] of [resort.base, resort.top]) {
      expect(lat).toBeGreaterThan(44.6);
      expect(lat).toBeLessThan(46.7);
      expect(lon).toBeGreaterThan(8.4);
      expect(lon).toBeLessThan(11.5);
    }
    expect(distanceKm(resort.base, resort.top)).toBeLessThan(15);
    if (resort.km) {
      expect(resort.km.easy + resort.km.medium + resort.km.hard).toBeCloseTo(resort.km.total, 0);
    }
    if (resort.opening) {
      expect(resort.opening).toMatch(/^202[67]-\d{2}-\d{2}$/);
    }
  });
});

describe("navigazione tra tappe", () => {
  it("chiude l'anello tra ultima e prima", () => {
    const first = resorts[0]!;
    const last = resorts.at(-1)!;
    expect(getNeighbours(first.slug)?.prev.slug).toBe(last.slug);
    expect(getNeighbours(last.slug)?.next.slug).toBe(first.slug);
  });

  it("restituisce null o undefined per uno slug sconosciuto", () => {
    expect(getNeighbours("non-esiste")).toBeNull();
    expect(getResort("non-esiste")).toBeUndefined();
    expect(getNearby("non-esiste")).toEqual([]);
  });

  it("ordina i vicini per distanza ed esclude la partenza", () => {
    const near = getNearby("livigno", 4);
    expect(near).toHaveLength(4);
    expect(near.map((item) => item.resort.slug)).not.toContain("livigno");
    expect(near.map((item) => item.km)).toEqual(near.map((item) => item.km).sort((a, b) => a - b));
  });
});
