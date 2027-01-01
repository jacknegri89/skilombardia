import type { Count, Opening, Place } from "@/lib/openings";
import { linesOf, tablesOf, textOf } from "./html";

/** Quello che si ricava da una pagina; provenienza e ora le aggiunge chi la scarica. */
export type Parsed = Pick<Opening, "lifts" | "slopes" | "liftList" | "slopeList" | "declared">;

const EMPTY: Parsed = { lifts: null, slopes: null, liftList: [], slopeList: [], declared: null };
const STATE = /^(?:[✓✔✗✘×]\s*)?(apert|chius)[oaie]$/i;
const SMALL_WORDS = new Set(["a", "al", "da", "de", "degli", "dei", "del", "della", "delle", "di", "e", "la"]);
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
/** Oltre questi numeri la pagina è cambiata e stiamo contando altro. */
const MOST_PLACES = 150;

/** Vero se aperto, falso se chiuso, null se il testo non è uno stato. */
function stateOf(text: string): boolean | null {
  const found = STATE.exec(text.trim());
  if (!found) {
    return null;
  }
  return found[1]!.toLowerCase() === "apert";
}

function capitalize(word: string, start: number): string {
  const lower = word.toLowerCase();
  if (start > 0 && SMALL_WORDS.has(lower)) {
    return lower;
  }
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Le parole scritte tutte in maiuscolo si leggono male in elenco; le sigle fino a due lettere restano. */
export function tidyName(raw: string): string {
  const name = raw.replace(/^\d+[\s-]+(?=\p{L})/u, "").replaceAll(/\s+/g, " ").trim();
  let shouted = /\p{Lu}{3,}/gu;
  if (name === name.toUpperCase()) {
    shouted = /\p{Lu}+/gu;
  }
  return name.replaceAll(shouted, capitalize);
}

function tally(list: Place[]): Count | null {
  if (list.length === 0) {
    return null;
  }
  return { open: list.filter(({ open }) => open).length, total: list.length };
}

function countOf(open: string | undefined, total: string | undefined): Count | null {
  const count = { open: Number(open), total: Number(total) };
  if (!Number.isInteger(count.open) || !Number.isInteger(count.total) || count.total < 1 || count.total > MOST_PLACES || count.open > count.total) {
    return null;
  }
  return count;
}

function lists(liftList: Place[], slopeList: Place[], declared: string | null = null): Parsed {
  return { lifts: tally(liftList), slopes: tally(slopeList), liftList, slopeList, declared };
}

/** Righe con un nome nella colonna indicata e uno stato in una cella qualsiasi. */
function placesIn(rows: string[][], nameColumn: number): Place[] {
  return rows.flatMap((cells) => {
    const name = tidyName(cells[nameColumn] ?? "");
    const open = cells.map(stateOf).find((state) => state !== null);
    if (!name || open === undefined || open === null) {
      return [];
    }
    return [{ name, open }];
  });
}

function tableWith(tables: string[][][], heading: RegExp): string[][] {
  return tables.find((rows) => heading.test((rows[0] ?? []).join(" | "))) ?? [];
}

/** Il pezzo di pagina fra due titoli, estremi esclusi. */
function between(lines: string[], start: RegExp, end: RegExp): string[] {
  const from = lines.findIndex((line) => start.test(line));
  if (from < 0) {
    return [];
  }
  const rest = lines.slice(from + 1);
  const to = rest.findIndex((line) => end.test(line));
  if (to < 0) {
    return [];
  }
  return rest.slice(0, to);
}

/** Elenchi senza tabella: il nome sta `offset` righe sopra lo stato. */
function placesAbove(lines: string[], offset: number): Place[] {
  return lines.flatMap((line, i) => {
    const open = stateOf(line);
    const name = tidyName(lines[i - offset] ?? "");
    if (open === null || !name) {
      return [];
    }
    return [{ name, open }];
  });
}

/** "Skilift Salmurano : APERTO" */
function placesInline(lines: string[]): Place[] {
  return lines.flatMap((line) => {
    const cut = line.lastIndexOf(":");
    const open = stateOf(line.slice(cut + 1));
    if (cut < 1 || open === null) {
      return [];
    }
    return [{ name: tidyName(line.slice(0, cut)), open }];
  });
}

function writtenDate(text: string): string | null {
  const found = /(\d{1,2})\s+([a-z]+)\s+(20\d\d)/i.exec(text);
  const month = MONTHS.indexOf(found?.[2]?.toLowerCase() ?? "") + 1;
  if (!found || month === 0) {
    return null;
  }
  return `${found[3]}-${String(month).padStart(2, "0")}-${found[1]!.padStart(2, "0")}`;
}

export function parseMadesimo(html: string): Parsed {
  const text = textOf(html);
  const lifts = /Impianti aperti\s+(\d+)\s*\/\s*(\d+)/i.exec(text);
  const slopes = /Piste aperte\s+(\d+)\s*\/\s*(\d+)/i.exec(text);
  return { ...EMPTY, lifts: countOf(lifts?.[1], lifts?.[2]), slopes: countOf(slopes?.[1], slopes?.[2]) };
}

export function parseTonale(html: string): Parsed {
  const text = textOf(html);
  const lifts = /(\d+)\s*\/\s*(\d+)\s+Impianti aperti/i.exec(text);
  const slopes = /(\d+)\s*\/\s*(\d+)\s+Piste aperte/i.exec(text);
  return { ...EMPTY, lifts: countOf(lifts?.[1], lifts?.[2]), slopes: countOf(slopes?.[1], slopes?.[2]) };
}

/** La pagina elenca gli impianti con il loro stato; le piste compaiono solo in percentuale di chilometri. */
export function parseLivigno(html: string): Parsed {
  const cards = html.matchAll(/resort-card__state--(open|close)\b[\s\S]*?<h3[^>]*resort-card__title[^>]*>([\s\S]*?)<\/h3>/gi);
  const liftList = [...cards].map(([, state, title]) => ({ name: tidyName(textOf(title ?? "").replace(/^N°\s*\S+\s*/i, "")), open: state!.toLowerCase() === "open" }));
  return lists(liftList, []);
}

/** Bormio e Cima Piazzi stanno sulla stessa pagina, in tabelle separate per gli impianti e unica per le piste. */
export function parseBormio(html: string, panel: string, area: string): Parsed {
  const marker = html.indexOf(`data-gp-impianti-panel="${panel}"`);
  if (marker < 0) {
    return EMPTY;
  }
  const [lifts = []] = tablesOf(html.slice(marker));
  const slopes = tableWith(tablesOf(html), /Nome Pista.*Comprensorio/i).filter((cells) => cells[3] === area);
  return lists(placesIn(lifts, 1), placesIn(slopes, 0));
}

export function parseSantaCaterina(html: string): Parsed {
  const tables = tablesOf(html);
  const withoutLetter = (rows: string[][]) => rows.map(([name = "", ...rest]) => [name.replace(/^[A-Z]\s+/, ""), ...rest]);
  return lists(placesIn(tableWith(tables, /NOME IMPIANTO/i), 0), placesIn(withoutLetter(tableWith(tables, /NOME PISTA/i)), 0));
}

export function parseAprica(html: string): Parsed {
  const tables = tablesOf(html);
  return lists(placesIn(tableWith(tables, /Tipologia impianto/i), 0), placesIn(tableWith(tables, /^Codice.*Km/i), 2));
}

export function parseMontePora(html: string): Parsed {
  const tables = tablesOf(html);
  return lists(placesIn(tableWith(tables, /NOME IMPIANTO/i), 1), placesIn(tableWith(tables, /NOME PISTA/i), 1));
}

export function parseManiva(html: string): Parsed {
  const tables = tablesOf(html);
  const stamp = /ULTIMO AGGIORNAMENTO\s*<time[^>]*datetime="(\d{4}-\d\d-\d\d)/i.exec(html);
  return lists(placesIn(tableWith(tables, /Nome impianto/i), 1), placesIn(tableWith(tables, /Stato \| Pista/i), 1), stamp?.[1] ?? null);
}

export function parseLizzola(html: string): Parsed {
  const slopes = /(\d+)\s*\/\s*(\d+)\s+piste aperte/i.exec(textOf(html));
  const updated = linesOf(html).find((line) => /^Aggiornato il /i.test(line)) ?? "";
  return { ...lists(placesIn(tableWith(tablesOf(html), /^Impianto.*Stato/i), 0), [], writtenDate(updated)), slopes: countOf(slopes?.[1], slopes?.[2]) };
}

export function parseColere(html: string): Parsed {
  const lines = linesOf(html);
  return lists(placesAbove(between(lines, /^Gli impianti$/i, /^ORARI IMPIANTI$/i), 1), placesAbove(between(lines, /^Le piste$/i, /^Gli impianti$/i), 1));
}

export function parseMontecampione(html: string): Parsed {
  const lines = linesOf(html);
  return lists(placesAbove(between(lines, /^APERTURE IMPIANTI$/i, /^APERTURE PISTE$/i), 2), placesAbove(between(lines, /^APERTURE PISTE$/i, /^Prezzi Skipass/i), 2));
}

export function parsePiazzatorre(html: string): Parsed {
  const lines = linesOf(html);
  return lists(placesAbove(between(lines, /^SITUAZIONE IMPIANTI$/i, /^SITUAZIONE PISTE$/i), 2), placesAbove(between(lines, /^SITUAZIONE PISTE$/i, /BOLLETTINO NEVE/i), 2));
}

export function parsePescegallo(html: string): Parsed {
  const lines = linesOf(html);
  return lists(placesInline(between(lines, /^IMPIANTI$/i, /^APERTURA\/CHIUSURA/i)), placesInline(between(lines, /^SITUAZIONE PISTE$/i, /^IMPIANTI$/i)));
}

/** Solo le piste: spunta verde o croce rossa accanto al nome. */
export function parseBorno(html: string): Parsed {
  const rows = html.matchAll(/class="ski-status"[^>]*>\s*<span class="fa fa-(check|remove|times)"[\s\S]*?class="ski-name"[^>]*>([\s\S]*?)<\/span>/gi);
  return lists([], [...rows].map(([, icon, name]) => ({ name: tidyName(textOf(name ?? "")), open: icon!.toLowerCase() === "check" })));
}

/** Il gestore elenca per nome solo ciò che è aperto e aggiunge il totale: i chiusi restano senza nome. */
export function parseBobbio(html: string): Parsed {
  const lines = linesOf(html);
  const read = (heading: RegExp) => {
    const from = lines.findIndex((line) => heading.test(line));
    const rest = lines.slice(from + 1);
    const to = rest.findIndex((line) => /^\d+ aperti su \d+$/i.test(line));
    if (from < 0 || to < 0) {
      return { count: null, list: [] };
    }
    const total = /^(\d+) aperti su (\d+)$/i.exec(rest[to]!);
    return { count: countOf(total?.[1], total?.[2]), list: rest.slice(0, to).map((name) => ({ name: tidyName(name.replace(/^(?:Cabinovia (?=CABINOVIA)|Tapis roulant (?=TAPPETO))/, "")), open: true })) };
  };
  const lifts = read(/^impianti aperti$/i);
  const slopes = read(/^piste aperte$/i);
  return { ...EMPTY, lifts: lifts.count, slopes: slopes.count, liftList: lifts.list, slopeList: slopes.list };
}

/** Meglio nessun dato che un conteggio nato da una pagina cambiata. */
export function isPlausible({ lifts, slopes }: Parsed): boolean {
  const known = [lifts, slopes].filter((count) => count !== null);
  return known.length > 0 && known.every(({ open, total }) => total >= 1 && total <= MOST_PLACES && open >= 0 && open <= total);
}
