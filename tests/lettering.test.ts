import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { measureEm, trackingFor, widestWord } from "@/components/resort/shared/fit";

const globals = readFileSync("src/styles/globals.css", "utf8");

function token(name: string): number {
  return Number(globals.match(new RegExp(`--lettere-${name}: (-?[\\d.]+)em`))?.[1]);
}

describe("spazio fra le lettere", () => {
  it("cresce quando il carattere si stringe", () => {
    const steps = [50, 62, 88, 105, 125].map(trackingFor);
    expect(steps).toEqual([...steps].sort((a, b) => b - a));
    expect(trackingFor(62)).toBeGreaterThan(0);
  });

  it("usa gli stessi valori nei titoli su misura e nei fogli di stile", () => {
    expect([62, 88, 105, 125].map(trackingFor)).toEqual(["strette", "medie", "normali", "larghe"].map(token));
  });

  it("non esce dai limiti del carattere", () => {
    expect(trackingFor(40)).toBe(trackingFor(50));
    expect(trackingFor(200)).toBe(trackingFor(150));
  });

  it("misura la parola più lunga e non tutta la frase", () => {
    expect(widestWord("La Superpanoramica accesa")).toBe(measureEm("Superpanoramica", 125));
  });
});

describe("nomi interi", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".css")).map((name) => readFileSync(join("src", name), "utf8"));

  it("il browser non divide mai le parole con il trattino", () => {
    expect(files.filter((css) => /hyphens:\s*auto/.test(css))).toEqual([]);
  });

  it("sulla mappa il nome si misura sulla larghezza vera e resta su una riga", () => {
    expect(files.filter((css) => /(?:\.plain|\.tour) h2 \{[^}]*var\(--em\)[^}]*white-space: nowrap/.test(css))).toHaveLength(2);
  });
});
