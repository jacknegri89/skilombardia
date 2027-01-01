import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { layoutOf, LAYOUTS } from "@/components/resort/layouts/assign";
import { getNeighbours, resorts } from "@/data/resorts";
import { getModel } from "@/data/satellite";
import { buyLink, dayPrice, getSkipass } from "@/data/skipass";
import { findResorts, type Search } from "@/lib/finder";
import { codeAt, skyOf, type MeteoData, type ResortMeteo } from "@/lib/meteo";

const slugs = resorts.map(({ slug }) => slug);

describe("impaginati", () => {
  it("usa tutti gli impaginati", () => {
    expect(new Set(slugs.map((slug) => layoutOf(slug).layout))).toEqual(new Set(LAYOUTS));
  });

  it.each(slugs)("%s non ripete l'impaginato della tappa successiva", (slug) => {
    const { next } = getNeighbours(slug)!;
    expect(layoutOf(slug).layout).not.toBe(layoutOf(next.slug).layout);
  });
});

describe("skipass", () => {
  it.each(slugs)("%s ha prezzi plausibili e collegamenti sicuri", (slug) => {
    const skipass = getSkipass(slug);
    for (const { euro } of skipass.prices) {
      expect(euro).toBeGreaterThan(0);
      expect(euro).toBeLessThan(2500);
    }
    const price = dayPrice(slug);
    if (price !== null) {
      expect(price).toBeGreaterThanOrEqual(10);
      expect(price).toBeLessThan(100);
      expect(skipass.pricesSource).toBeTruthy();
    }
    for (const url of [skipass.website, skipass.buyUrl, skipass.ticketsUrl, skipass.statusUrl, buyLink(slug)?.href]) {
      if (url) {
        expect(["https:", "http:"]).toContain(new URL(url).protocol);
      }
    }
  });
});

it("una promozione non passa per prezzo di listino", () => {
  expect(getSkipass("montecampione").prices.some(({ kind }) => kind === "promozione")).toBe(true);
  expect(dayPrice("montecampione")).toBeNull();
});

describe("foto satellitari", () => {
  it.each(slugs)("%s ha la foto recente su disco", (slug) => {
    expect(existsSync(path.join("public", getModel(slug).now.src))).toBe(true);
  });
});

describe("codici meteo", () => {
  it("sotto zero la pioggia diventa neve", () => {
    expect(skyOf(codeAt(63, -2))).toBe("neve");
    expect(skyOf(codeAt(63, 5))).toBe("pioggia");
    expect(skyOf(codeAt(0, -10))).toBe("sereno");
  });
});

function sample(overrides: Partial<ResortMeteo> = {}): ResortMeteo {
  const daily = ["2027-01-10", "2027-01-11"].map((date) => ({ date, code: 1, max: -2, min: -8, snow: 0, wind: 10, sun: 6 }));
  return { depthTop: 60, depthBase: 20, fresh: 5, avalanche: 2, daily, ...overrides } as unknown as ResortMeteo;
}

function meteoWith(changes: Record<string, Partial<ResortMeteo>> = {}): MeteoData {
  return { resorts: Object.fromEntries(slugs.map((slug) => [slug, sample(changes[slug])])) } as unknown as MeteoData;
}

const MILAN: Search = { from: [45.464, 9.19], city: "Milano", level: "medium", budget: null, wishes: [], day: 0 };

describe("dove scio", () => {
  it("esclude chi è fermo o solo estivo e conta tutti", () => {
    const { matches, closed, overBudget, unpriced } = findResorts(meteoWith(), MILAN);
    expect(matches.every(({ resort }) => resort.status === "attivo")).toBe(true);
    expect(matches.length + closed + overBudget + unpriced).toBe(35);
  });

  it("rispetta il limite di spesa", () => {
    const { matches, overBudget } = findResorts(meteoWith(), { ...MILAN, budget: 40 });
    expect(matches.length).toBeGreaterThan(0);
    expect(overBudget).toBeGreaterThan(0);
    expect(matches.every(({ price }) => price !== null && price <= 40)).toBe(true);
  });

  it("premia la neve quando è la cosa che conta", () => {
    const meteo = meteoWith({ colere: { depthTop: 200, fresh: 40 } });
    const { matches } = findResorts(meteo, { ...MILAN, wishes: ["snow"] });
    expect(matches[0]?.resort.slug).toBe("colere");
  });

  it("oggi premia chi ha più piste aperte, toglie chi è chiuso e nei giorni dopo le ignora", () => {
    const opening = (open: number, total: number) => ({ lifts: { open, total }, slopes: { open, total }, liftList: [], slopeList: [], declared: null, source: "", read: "" });
    const openings = { updated: "", problems: {}, resorts: { colere: opening(0, 5), madesimo: opening(37, 37), aprica: opening(2, 29) } };
    const search: Search = { ...MILAN, wishes: ["open"] };
    const today = findResorts(meteoWith(), search, openings);
    const place = (slug: string) => today.matches.findIndex(({ resort }) => resort.slug === slug);
    expect(place("madesimo")).toBe(0);
    expect(place("colere")).toBe(-1);
    expect(place("aprica")).toBeGreaterThan(place("madesimo"));
    expect(findResorts(meteoWith(), { ...search, day: 1 }, openings).matches).toEqual(findResorts(meteoWith(), { ...search, day: 1 }).matches);
  });

  it("tiene i punteggi fra 0 e 100 in ordine decrescente", () => {
    const scores = findResorts(meteoWith(), { ...MILAN, wishes: ["near", "cheap"] }).matches.map(({ score }) => score);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
    expect(Math.min(...scores)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...scores)).toBeLessThanOrEqual(100);
  });
});
