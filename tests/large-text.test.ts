import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((name) => /\.(css|tsx?)$/.test(name))
  .map((name) => ({ name, text: readFileSync(join("src", name), "utf8") }));

describe("testo ingrandito dal telefono", () => {
  it("i punti di svolta sono in rem, così seguono la grandezza del testo", () => {
    const inPixels = files.flatMap(({ name, text }) => (text.match(/\((?:min|max)-(?:width|height):\s*[\d.]+px\)/g) ?? []).map((query) => `${name}: ${query}`));
    expect(inPixels).toEqual([]);
  });

  it("la pagina chiede al browser di rispettare la grandezza scelta", () => {
    const layout = files.find(({ name }) => name.replaceAll("\\", "/") === "app/layout.tsx");
    expect(layout?.text).toContain('"text-scale": "scale"');
  });
});
