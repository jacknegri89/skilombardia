import { describe, expect, it } from "vitest";
import openings from "@/data/openings.json";
import { resorts } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import { mergeOpenings, readOpenings } from "../scripts/lib/opening-dates.mjs";
import { readPdf } from "../scripts/lib/pdf-text.mjs";
import { applyPrices, priceAt, pricesIn, seasonIn, seasonOn, toEuro, undated, undatedNote } from "../scripts/lib/price-reader.mjs";
import { RECIPES, WATCHED } from "../scripts/lib/price-recipes.mjs";

const TODAY = "2027-01-08";
const text = (...lines: string[]) => lines.join("\n");

describe("prezzi in una pagina", () => {
  it.each([["49,00", 49], ["40.50", 40.5], ["1.724,00", 1724], ["1745,00", 1745], ["790", 790]])("%s vale %d", (written, euro) => {
    expect(toEuro(written)).toBe(euro);
  });

  it("distingue i prezzi da date, percentuali e durate", () => {
    const page = text("Adulto : 44 € Junior : 34 €", "€ 399 / 455 / 575", "Sconto 20% · 40%", "dal 26/12/2026", "53 59", "3 ore", "€ 33,00**", "\u0080 18", "1.724,00 €");
    expect(pricesIn(page).map(({ euro }) => euro)).toEqual([44, 34, 399, 53, 59, 33, 18, 1724]);
  });

  it("segue le etichette nell'ordine e conta le colonne", () => {
    const page = text("Bassa stagione", "Giornaliero", "€ 31", "€ 22", "Alta stagione", "Giornaliero", "€ 44", "€ 33");
    expect(priceAt(page, { path: ["Alta stagione", "Giornaliero"] })).toBe(44);
    expect(priceAt(page, { path: ["Alta stagione", "Giornaliero"], nth: 2 })).toBe(33);
    expect(priceAt(page, { path: ["Giornaliero", "Alta stagione", "Giornaliero", "Giornaliero"] })).toBeNull();
  });

  it("non prende un prezzo lontano dalla sua etichetta", () => {
    const page = text("Giornaliero", "in biglietteria ".repeat(20), "€ 44");
    expect(priceAt(page, { path: ["Giornaliero"] })).toBeNull();
  });

  it("riconosce la stagione", () => {
    expect(seasonIn("Tariffe inverno 2027/2028", /inverno (20\d\d)/)).toBe("2027/28");
    expect(seasonIn("Tariffe", /inverno (20\d\d)/)).toBeNull();
    expect(seasonOn("2027-07-31")).toBe("2026/27");
    expect(seasonOn("2027-08-01")).toBe("2027/28");
  });
});

describe("prezzi nuovi", () => {
  const before = {
    season: "2026/27", checked: "2027-01-01", pricesSource: "https://esempio.it/", note: "Online costa meno. Aperto dal 26 dicembre 2026.",
    prices: [
      { label: "Giornaliero adulto, alta stagione (26/12-6/1)", euro: 50, kind: "giornaliero" },
      { label: "Giornaliero junior (2011-2019)", euro: 40, kind: "ridotto" },
      { label: "Stagionale adulto", euro: 700, kind: "stagionale" },
    ],
  };
  const read = (euros: (number | null)[], season: string | null = "2026/27") => applyPrices(before, { euros, season, source: "https://esempio.it/" }, TODAY);

  it("un ritocco entra con la data del controllo", () => {
    const { resort, problems } = read([52, 41, 720]);
    expect(problems).toEqual([]);
    expect(resort.prices.map(({ euro }: { euro: number }) => euro)).toEqual([52, 41, 720]);
    expect(resort.checked).toBe(TODAY);
    expect(resort.note).toBe(before.note);
  });

  it.each([
    ["un prezzo sparito", [52, null, 720]],
    ["un salto non credibile", [520, 41, 720]],
    ["un ridotto più caro dell'intero", [45, 48, 720]],
    ["uno stagionale al prezzo del giornaliero", [50, 40, 50]],
  ])("%s non entra e resta tutto com'era", (_, euros) => {
    const { resort, problems } = read(euros as (number | null)[]);
    expect(resort).toBe(before);
    expect(problems.length).toBeGreaterThan(0);
  });

  it("con la stagione nuova spariscono date e anni della vecchia", () => {
    const { resort } = read([54, 43, 760], "2027/28");
    expect(resort.season).toBe("2027/28");
    expect(resort.prices.map(({ label }: { label: string }) => label)).toEqual(["Giornaliero adulto, alta stagione", "Giornaliero junior", "Stagionale adulto"]);
    expect(resort.note).toBe("Online costa meno.");
  });

  it("un listino più vecchio di quello pubblicato si segnala", () => {
    expect(read([50, 40, 700], "2025/26")).toMatchObject({ resort: before, problems: [expect.stringContaining("2025/26")] });
  });

  it("lascia le parentesi senza date", () => {
    expect(undated("Mattiniero (9-13)")).toBe("Mattiniero (9-13)");
    expect(undatedNote("Listino 2025/26; skipass in biglietteria.")).toBe("Skipass in biglietteria.");
    expect(undatedNote(null)).toBeNull();
  });
});

describe("date di apertura", () => {
  const row = (day: string, place: string) => `<li><time datetime="${day}">x</time><a href="/sci/${place}">x</a></li>`;
  const page = (season: string, ...rows: string[]) => `<title>Apertura impianti in Lombardia ${season}: le date</title>${rows.join("")}`;
  const before = { season: "2026/27", checked: "2027-01-01", dates: { livigno: "2026-11-28", colere: "2026-12-04" } };
  const nine = ["livigno", "aprica", "borno", "maniva", "selvino", "pescegallo", "monte-pora", "bormio-ski", "santa-caterina"];

  it("legge solo i comprensori conosciuti e i giorni possibili", () => {
    const read = readOpenings(page("2027/28", row("2027-11-27", "bormio-ski"), row("2027-11-27", "cervinia"), row("2026-11-27", "livigno")));
    expect(read).toEqual({ season: "2027/28", dates: { bormio: "2027-11-27" } });
    expect(() => readOpenings("<title>Panorama</title>")).toThrow();
  });

  it("nella stessa stagione tiene la data sparita, in quella nuova no", () => {
    const same = mergeOpenings(before, readOpenings(page("2026/27", ...nine.map((place) => row("2026-12-05", place)))), TODAY);
    expect(same.openings.dates).toMatchObject({ livigno: "2026-12-05", colere: "2026-12-04" });
    const next = mergeOpenings(before, readOpenings(page("2027/28", ...nine.map((place) => row("2027-12-04", place)))), TODAY);
    expect(next.openings).toMatchObject({ season: "2027/28", checked: TODAY });
    expect(next.openings.dates).not.toHaveProperty("colere");
  });

  it("una pagina quasi vuota non cancella nulla", () => {
    const few = mergeOpenings(before, readOpenings(page("2026/27", row("2026-12-05", "livigno"))), TODAY);
    expect(few).toMatchObject({ openings: before, problems: [expect.any(String)] });
    expect(mergeOpenings(before, readOpenings(page("2027/28")), TODAY)).toEqual({ openings: before, problems: [] });
  });
});

/** Un PDF di una pagina con le scritte nei punti dati; l'indice interno manca e il lettore lo ricostruisce. */
function pdfWith(words: [text: string, x: number, y: number][]): Uint8Array {
  const drawing = words.map(([text, x, y]) => `BT /F1 10 Tf ${x} ${y} Td (${text}) Tj ET`).join("\n");
  return new TextEncoder().encode(`%PDF-1.4
1 0 obj <</Type/Catalog/Pages 2 0 R>> endobj
2 0 obj <</Type/Pages/Kids[3 0 R]/Count 1>> endobj
3 0 obj <</Type/Page/Parent 2 0 R/MediaBox[0 0 400 400]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>> endobj
4 0 obj <</Length ${drawing.length}>> stream
${drawing}
endstream endobj
5 0 obj <</Type/Font/Subtype/Type1/BaseFont/Helvetica>> endobj
trailer <</Root 1 0 R>>
%%EOF`);
}

describe("listini in PDF", () => {
  it("rimette le colonne in ordine, anche se il file le scrive sparse", async () => {
    const text = await readPdf(pdfWith([["74,50", 300, 199], ["Adulto", 300, 300], ["1", 20, 200], ["Junior", 150, 301], ["37,00", 150, 200]]));
    expect(text).toBe("Junior Adulto\n1 37,00 74,50");
    expect(priceAt(text, { path: [/Adulto$/, /^1/], nth: 2 }, true)).toBe(74.5);
  });
});

describe("ricette", () => {
  it.each(Object.entries(RECIPES))("%s ha un percorso per ogni prezzo", (slug, recipe) => {
    const { prices, checked, ticketsUrl } = getSkipass(slug);
    expect(recipe.prices).toHaveLength(prices.length);
    expect(checked).toMatch(/^20\d\d-\d\d-\d\d$/);
    expect((recipe as { page?: string }).page ?? ticketsUrl).toMatch(/^https:/);
  });

  it("nessun listino resta senza controllo", () => {
    const priced = resorts.filter(({ slug }) => getSkipass(slug).prices.length > 0).map(({ slug }) => slug);
    const followed = [...Object.keys(RECIPES), ...Object.keys(WATCHED), "valmalenco"];
    expect(priced.toSorted()).toEqual(followed.toSorted());
  });

  it("le date di apertura riguardano comprensori esistenti", () => {
    const slugs = resorts.map(({ slug }) => slug);
    expect(Object.keys(openings.dates).filter((slug) => !slugs.includes(slug))).toEqual([]);
  });
});
