import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resortContent } from "@/data/content";
import photosJson from "@/data/photos.json";
import { resorts } from "@/data/resorts";
import type { PhotoMap } from "@/data/types";

const photos: PhotoMap = photosJson;
const slugs = resorts.map((resort) => resort.slug);
const words = (text: string): number => text.trim().split(/\s+/).length;
const FREE_LICENSE = /^(CC0|CC BY(-SA)? \d|CC BY(-SA)? \d\.\d( \w+)?|Public domain|PDM)/i;

function expectWords(label: string, text: string, min: number, max: number): void {
  const count = words(text);
  expect(count, `${label}: ${count} parole`).toBeGreaterThanOrEqual(min);
  expect(count, `${label}: ${count} parole`).toBeLessThanOrEqual(max);
}

describe("contenuti editoriali", () => {
  it("copre tutti i comprensori e nessun altro", () => {
    expect(Object.keys(resortContent).sort()).toEqual([...slugs].sort());
  });

  it.each(resorts.map((resort) => [resort.slug, resort] as const))("%s rispetta i limiti", (slug, resort) => {
    const content = resortContent[slug];
    if (!content) {
      throw new Error(`Contenuto mancante: ${slug}`);
    }

    expectWords("kicker", content.kicker, 1, 4);
    expectWords("manifesto", content.manifesto, 4, 7);
    expectWords("aboutTitle", content.aboutTitle, 1, 9);
    content.about.forEach((text, index) => expectWords(`about ${index}`, text, 35, 60));

    const limits = { main: [3, 5], detour: [1, 3] } as const;
    const [min, max] = limits[resort.kind];
    expect(content.stories.length).toBeGreaterThanOrEqual(min);
    expect(content.stories.length).toBeLessThanOrEqual(max);
    for (const story of content.stories) {
      expectWords(story.title, story.title, 1, 6);
      expectWords(story.title, story.text, 25, 50);
    }

    expect(content.sources.length).toBeGreaterThan(0);
    for (const source of content.sources) {
      expect(new URL(source).protocol).toBe("https:");
    }
  });

  it("non usa lineette lunghe", () => {
    expect(JSON.stringify(resortContent)).not.toContain("\u2014");
  });

  it("dichiara lo stato dei comprensori fermi", () => {
    const stopped = resorts.filter((resort) => resort.status === "fermo");
    expect(stopped.length).toBeGreaterThan(0);
    for (const resort of stopped) {
      expect(resortContent[resort.slug]?.about.join(" ")).toMatch(/skiresort\.it.*temporaneamente non in funzione|impianti risultano fermi/i);
    }
  });
});

describe("fotografie", () => {
  it("ha una voce per ogni comprensorio", () => {
    expect(Object.keys(photos).sort()).toEqual([...slugs].sort());
  });

  it.each(slugs)("%s: file, autore e licenza", (slug) => {
    for (const photo of photos[slug] ?? []) {
      const file = path.join("public", photo.src);
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
      expect(photo.width).toBeGreaterThan(photo.height);
      expect(photo.alt.length).toBeGreaterThan(20);
      expect(photo.author).not.toBe("");
      expect(photo.author).not.toMatch(/<|>/);
      expect(photo.license).toMatch(FREE_LICENSE);
      expect(photo.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });
});
