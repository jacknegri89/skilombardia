/**
 * Lettura dei prezzi da una pagina o da un PDF dei gestori, senza rete: riceve il testo, restituisce numeri.
 * Ogni prezzo ha un percorso di etichette da seguire nell'ordine ("Alta stagione" → "Giornaliero") e la sua posizione dopo l'ultima.
 */

const AMOUNT = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,4}(?:[.,]\d{1,2})?`;
const END = String.raw`(?![\d%]|[.,]\d)`;
/** Alcune pagine scrivono l'euro con il codice 128 di Windows. */
const EURO = "[€\u0080]";
/** Vale come prezzo un numero accanto all'euro, oppure una riga fatta solo di numeri. */
const MONEY = new RegExp(`${EURO}\\s*(${AMOUNT})${END}|(?<![\\d.,/])(${AMOUNT})\\s*${EURO}`, "g");
const NUMBERS_ONLY = new RegExp(`^(?:${AMOUNT})(?: (?:${AMOUNT}))*\\**$`);
const PDF_MONEY = /(?<![\d.,/])(\d{1,4}[.,]\d{2})(?![\d]|[.,]\d)/g;
/** Un prezzo lontano dalla sua etichetta appartiene a qualcos'altro. */
const REACH = 90;
const REACH_PER_PRICE = 14;

export function toEuro(text) {
  let plain = text.replace(",", ".");
  if (/^\d{1,3}(\.\d{3})+(,|$)/.test(text)) {
    plain = text.replaceAll(".", "").replace(",", ".");
  }
  return Number(plain);
}

/** Posizione e valore di ogni prezzo del testo, in ordine. */
export function pricesIn(text, isPdf = false) {
  if (isPdf) {
    return [...text.matchAll(PDF_MONEY)].map((match) => ({ at: match.index, euro: toEuro(match[1]) }));
  }
  const found = [];
  let start = 0;
  for (const line of text.split("\n")) {
    if (NUMBERS_ONLY.test(line)) {
      for (const match of line.matchAll(new RegExp(AMOUNT, "g"))) {
        found.push({ at: start + match.index, euro: toEuro(match[0]) });
      }
    } else {
      for (const match of line.matchAll(MONEY)) {
        found.push({ at: start + match.index, euro: toEuro(match[1] ?? match[2]) });
      }
    }
    start += line.length + 1;
  }
  return found;
}

const escape = (text) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

function stepPattern(step) {
  if (step instanceof RegExp) {
    return new RegExp(step.source, "gm");
  }
  return new RegExp(`^${escape(step)}$`, "gm");
}

/** Il prezzo in fondo al percorso; null se un'etichetta manca o il prezzo è troppo lontano. */
export function priceAt(text, { path, nth = 1 }, isPdf = false) {
  let cursor = 0;
  for (const step of path) {
    const pattern = stepPattern(step);
    pattern.lastIndex = cursor;
    const match = pattern.exec(text);
    if (!match) {
      return null;
    }
    cursor = match.index + match[0].length;
  }
  const found = pricesIn(text, isPdf).filter(({ at }) => at >= cursor)[nth - 1];
  if (!found || found.at - cursor > REACH + nth * REACH_PER_PRICE) {
    return null;
  }
  return found.euro;
}

/** "2026/27" dall'anno d'inizio scritto nella pagina: il primo gruppo dell'espressione. */
export function seasonIn(text, pattern) {
  const year = Number(pattern.exec(text)?.[1]);
  if (!year) {
    return null;
  }
  return `${year}/${String(year + 1).slice(2)}`;
}

/** Stagione sciistica di un giorno: da agosto si guarda all'inverno che arriva. */
export function seasonOn(day) {
  const [year, month] = day.split("-").map(Number);
  let first = year - 1;
  if (month >= 8) {
    first = year;
  }
  return `${first}/${String(first + 1).slice(2)}`;
}

/** Nella stessa stagione i listini si ritoccano; da una stagione all'altra cambiano di più. */
const SAME_SEASON = [0.7, 1.45];
const NEW_SEASON = [0.55, 1.8];

/** Motivi per non fidarsi di un prezzo letto; elenco vuoto se è credibile. */
export function doubtsOn(prices, before, isNewSeason) {
  let limits = SAME_SEASON;
  if (isNewSeason) {
    limits = NEW_SEASON;
  }
  const doubts = prices.flatMap(({ label, euro }, i) => {
    const change = euro / before[i].euro;
    if (change >= limits[0] && change <= limits[1]) {
      return [];
    }
    return [`«${label}» passerebbe da ${before[i].euro} a ${euro} euro`];
  });
  const day = Math.max(0, ...prices.filter(({ kind }) => kind === "giornaliero").map(({ euro }) => euro));
  for (const { label, euro, kind } of prices) {
    const tooLow = ["plurigiornaliero", "stagionale"].includes(kind) && euro <= day;
    const tooHigh = ["mezza-giornata", "ridotto"].includes(kind) && day > 0 && euro > day;
    if (tooLow || tooHigh) {
      doubts.push(`«${label}» (${euro} euro) non torna con il giornaliero (${day} euro)`);
    }
  }
  return doubts;
}

/** Con il listino nuovo le date e gli anni di nascita fra parentesi non valgono più. */
export function undated(label) {
  return label.replaceAll(/ \([^)]*(?:\d\/\d|20\d\d)[^)]*\)/g, "");
}

/** Toglie dalla nota le frasi legate a una stagione passata. */
export function undatedNote(note) {
  const kept = (note ?? "").split(/(?<=[.;])\s+/).filter((sentence) => sentence && !/20\d\d/.test(sentence)).join(" ");
  if (!kept) {
    return null;
  }
  return kept[0].toUpperCase() + kept.slice(1);
}

/**
 * Applica al comprensorio i prezzi letti (nello stesso ordine; null se non trovato) e spiega che cosa non torna.
 * Con una stagione nuova vale tutto o niente: un listino a metà mescolerebbe due anni.
 */
export function applyPrices(resort, { euros, season, source }, today) {
  const nextSeason = season ?? resort.season;
  const isNewSeason = nextSeason !== resort.season;
  if (isNewSeason && nextSeason < resort.season) {
    return { resort, problems: [`la pagina riporta il listino ${nextSeason}, più vecchio di quello del sito (${resort.season})`] };
  }
  const missing = resort.prices.filter((_, i) => euros[i] === null).map(({ label }) => `«${label}» non si trova più nella pagina`);
  if (missing.length > 0) {
    return { resort, problems: missing };
  }
  const prices = resort.prices.map((price, i) => ({ ...price, euro: euros[i] }));
  const doubts = doubtsOn(prices, resort.prices, isNewSeason);
  if (doubts.length > 0) {
    return { resort, problems: doubts };
  }
  const next = { ...resort, prices, season: nextSeason, pricesSource: source, checked: today };
  if (isNewSeason) {
    next.prices = prices.map((price) => ({ ...price, label: undated(price.label) }));
    next.note = undatedNote(resort.note);
  }
  return { resort: next, problems: [] };
}
