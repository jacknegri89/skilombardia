import { describe, expect, it } from "vitest";
import { resorts } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import { openShare, openText, problemsKey, type Opening } from "@/lib/openings";
import {
  isPlausible, parseAprica, parseBobbio, parseBormio, parseBorno, parseColere, parseLivigno, parseLizzola, parseMadesimo, parseManiva, parseMontecampione, parsePescegallo,
  parsePiazzatorre, parseSantaCaterina, parseTonale, tidyName,
} from "@/server/openings/parse";
import { problemOf } from "@/server/openings/health";
import { SOURCES } from "@/server/openings/sources";

const table = (...rows: string[][]) => `<table>${rows.map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</table>`;
const blocks = (...lines: string[]) => lines.map((line) => `<p>${line}</p>`).join("\n");

describe("lettura delle aperture dai siti dei gestori", () => {
  it("legge i totali di Madesimo e di Ponte di Legno-Tonale", () => {
    expect(parseMadesimo(table(["Impianti aperti", "10/11"], ["Piste aperte", "33/37"]))).toMatchObject({ lifts: { open: 10, total: 11 }, slopes: { open: 33, total: 37 } });
    expect(parseTonale("<div>27/29</div> <span>Impianti aperti</span><div>32/46</div><p>Piste Aperte</p>")).toMatchObject({ lifts: { open: 27, total: 29 }, slopes: { open: 32, total: 46 } });
  });

  it("conta gli impianti di Livigno e non inventa le piste", () => {
    const card = (state: string, name: string) => `<div class="resort-card__state resort-card__state--${state}"></div><h3 class="resort-card__title"><span>N° 26</span> ${name}</h3>`;
    const parsed = parseLivigno(card("open", "Seggiovia Trepalle") + card("close", "Seggiovia Olympic Park"));
    expect(parsed).toMatchObject({ lifts: { open: 1, total: 2 }, slopes: null });
    expect(parsed.liftList[1]).toEqual({ name: "Seggiovia Olympic Park", open: false });
  });

  it("tiene separati Bormio e Cima Piazzi, che stanno sulla stessa pagina", () => {
    const lifts = (...rows: string[][]) => table(["StatoTipo", "Nome impianto"], ...rows);
    const html = `<div data-gp-impianti-panel="Bormio">${lifts(["Aperto", "1 Bormio - Bormio 2000"], ["Chiuso", "2 Cimino"])}</div>
      <div data-gp-impianti-panel="Cima Piazzi-San Colombano">${lifts(["Aperto", "1 Forte Tade"])}</div>
      ${table(["Nome Pista", "Difficoltà", "Stato", "Comprensorio"], ["A1 Cervi", "Rossa", "Aperto", "S. Colombano"], ["A1 Stelvio", "Rossa", "Chiuso", "Bormio"])}`;
    expect(parseBormio(html, "Bormio", "Bormio")).toMatchObject({ lifts: { open: 1, total: 2 }, slopes: { open: 0, total: 1 } });
    expect(parseBormio(html, "Cima Piazzi-San Colombano", "S. Colombano")).toMatchObject({ lifts: { open: 1, total: 1 }, slopes: { open: 1, total: 1 } });
  });

  it("legge le tabelle con nome e stato", () => {
    const santa = parseSantaCaterina(table(["NOME PISTA", "STATO APERTURA"], ["A Deborah Compagnoni", "APERTA"], ["E Gavia", "CHIUSA"]) + table(["NOME IMPIANTO", "STATO APERTURA"], ["1 Cabinovia Plaghera", "APERTA"]));
    expect(santa.slopeList).toEqual([{ name: "Deborah Compagnoni", open: true }, { name: "Gavia", open: false }]);
    expect(santa.lifts).toEqual({ open: 1, total: 1 });
    expect(parseAprica(table(["Codice", "", "", "Km", ""], ["O", "", "K", "1.40", "Chiusa"]) + table(["", "Tipologia impianto", ""], ["PUNCERA", "Seggiovia", "Aperta"]))).toMatchObject({ lifts: { open: 1, total: 1 }, slopes: { open: 0, total: 1 } });
  });

  it("riporta la data dichiarata dal gestore", () => {
    const lizzola = parseLizzola(`<b>7/8</b> piste aperte ${table(["Impianto", "Stato"], ["Due Baite", "Aperto"])}<p>Aggiornato il 28 Dicembre 2026, 20:13</p>`);
    expect(lizzola).toMatchObject({ declared: "2026-12-28", lifts: { open: 1, total: 1 }, slopes: { open: 7, total: 8 } });
    const maniva = `Ultimo aggiornamento <time datetime="2026-12-31T15:05:26+01:00">oggi</time>${table(["Stato", "Pista", "Difficoltà"], ["✓ Aperta", "Zocchi", "Facile"])}`;
    expect(parseManiva(maniva)).toMatchObject({ declared: "2026-12-31", slopes: { open: 1, total: 1 }, lifts: null });
  });

  it("legge gli elenchi senza tabella", () => {
    expect(parseColere(blocks("Le piste", "1", "Vilminore", "APERTA", "4500", "Italia", "CHIUSA", "Gli impianti", "A", "Capanno", "CHIUSO", "ORARI IMPIANTI"))).toMatchObject({ slopes: { open: 1, total: 2 }, lifts: { open: 0, total: 1 } });
    expect(parsePiazzatorre(blocks("SITUAZIONE IMPIANTI", "SEGGIOVIA GREMEI 1", "Piazzo - Gremelli", "APERTO", "SITUAZIONE PISTE", "PISTA DEL BOSCO", "rossa", "CHIUSO", "❄ BOLLETTINO NEVE")).liftList).toEqual([{ name: "Seggiovia Gremei 1", open: true }]);
    expect(parseMontecampione(blocks("APERTURE IMPIANTI", "Plan - Larice", "Seggiovia triposto", "Aperto", "APERTURE PISTE", "Gardena", "BLU", "Chiuso", "Prezzi Skipass"))).toMatchObject({ lifts: { open: 1, total: 1 }, slopes: { open: 0, total: 1 } });
    expect(parsePescegallo(blocks("SITUAZIONE PISTE", "Scala : APERTA", "IMPIANTI", "Tapis roulant Salmurano : CHIUSO", "APERTURA/CHIUSURA STAGIONALE", "Festivi : APERTO"))).toMatchObject({ slopes: { open: 1, total: 1 }, lifts: { open: 0, total: 1 } });
  });

  it("legge spunte e totali di Borno e Bobbio", () => {
    const row = (icon: string, name: string) => `<div class="ski-status"> <span class="fa fa-${icon}"></span></div><span class="ski-name">${name}</span>`;
    expect(parseBorno(row("check", "Ogne") + row("remove", "Col de Serf"))).toMatchObject({ slopes: { open: 1, total: 2 }, lifts: null });
    expect(parseBobbio(blocks("impianti aperti", "Seggiovia CAMOSCI", "1 aperti su 2", "piste aperte", "BAITE", "1 aperti su 3"))).toMatchObject({ lifts: { open: 1, total: 2 }, slopes: { open: 1, total: 3 }, liftList: [{ name: "Seggiovia Camosci", open: true }] });
  });

  it("scarta una pagina vuota o cambiata", () => {
    for (const { parse } of Object.values(SOURCES)) {
      expect(isPlausible(parse("<html><body><p>Sito in manutenzione</p></body></html>"))).toBe(false);
    }
    expect(isPlausible(parseMadesimo(table(["Impianti aperti", "12/11"])))).toBe(false);
  });

  it("rende leggibili i nomi in maiuscolo", () => {
    expect(tidyName("PIANA DEI GALLI")).toBe("Piana dei Galli");
    expect(tidyName("Seggiovia Pian de L'Asen")).toBe("Seggiovia Pian de L'Asen");
  });

  it("ogni fonte è di un comprensorio esistente con un sito conosciuto", () => {
    for (const [slug, { url }] of Object.entries(SOURCES)) {
      expect(resorts.some((resort) => resort.slug === slug)).toBe(true);
      const { website, statusUrl } = getSkipass(slug);
      expect([website, statusUrl].map((address) => address && new URL(address).host)).toContain(new URL(url).host);
    }
  });
});

describe("testo delle aperture", () => {
  const opening: Opening = { lifts: { open: 1, total: 1 }, slopes: { open: 6, total: 9 }, liftList: [], slopeList: [], declared: null, source: "", read: "" };
  it("scrive e ordina per quota di piste aperte", () => {
    expect(openText(opening).replaceAll("\u00A0", " ")).toBe("1 impianto su 1, 6 piste su 9");
    expect(openShare(opening)).toBeCloseTo(0.667, 2);
    expect(openShare(null)).toBe(-1);
  });
});

describe("letture da sistemare", () => {
  const parsed = { lifts: { open: 1, total: 2 }, slopes: { open: 3, total: 4 }, liftList: [], slopeList: [], declared: null };
  it("distingue pagina cambiata, voce mancante e gestori che ne pubblicano una sola", () => {
    expect(problemOf(parsed)).toBeNull();
    expect(problemOf({ ...parsed, slopes: null })).toBe("voce");
    expect(problemOf({ ...parsed, slopes: null }, "lifts")).toBeNull();
    expect(problemOf({ ...parsed, lifts: null, slopes: null }, "lifts")).toBe("pagina");
  });
  it("lo stesso guasto ha sempre la stessa chiave", () => {
    expect(problemsKey({ colere: "pagina", aprica: "sito" })).toBe(problemsKey({ aprica: "sito", colere: "pagina" }));
    expect(problemsKey({})).toBe("");
  });
});
