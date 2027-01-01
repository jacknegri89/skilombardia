/**
 * Dove stanno i prezzi nelle pagine dei gestori. Ogni elenco segue l'ordine dei prezzi in src/data/skipass.json.
 *
 *   path     etichette da seguire nell'ordine: una stringa è una riga intera, un'espressione regolare può prenderne un pezzo
 *   nth      quale prezzo dopo l'ultima etichetta (1 se manca)
 *   pdf      il prezzo sta nel PDF collegato alla pagina, non nella pagina
 *   season   dove la pagina scrive l'anno d'inizio della stagione
 *
 * Chi manca pubblica i prezzi solo in un'immagine o non vuole letture automatiche: vedi WATCHED.
 */

const bormioSkipass = (area) => {
  const heading = `SKIPASS 4 ORE E 1 GIORNO VALIDI SOLO PER LA SKI AREA DI ${area}`;
  // Le tre stagioni, dalla promozionale all'alta, ripetono gli stessi titoli.
  const low = [heading, heading];
  const high = [heading, heading, heading];
  return { low, high };
};
const BORMIO = bormioSkipass("BORMIO");
const SANTA_CATERINA = bormioSkipass("SANTA CATERINA");
const CIMA_PIAZZI = bormioSkipass("CIMA PIAZZI-SAN COLOMBANO");
const BORMIO_PDF = /Tariffario-Bormio-Skipass[^"/]*ITA[^"/]*\.pdf$/i;
const BORMIO_SEASON = /tariffe (20\d\d)\/20\d\d/;
const BORMIO_PASS = { pdf: true, path: [/^\s*SKIPASS STAGIONALE/, /^\s*Adulto/] };

/** Le stesse date compaiono prima nei filtri: la tabella comincia dove alla data seguono le ore. */
const TONALE_TABLE = /^Inizio stagione - .*\n3 ore$/;
const TONALE_HIGH = [TONALE_TABLE, /^2\d\.12\.\d{4} - \d\d\.01\.\d{4}$/];
const TONALE_MID = [TONALE_TABLE, /^1\d\.01\.\d{4} - \d\d\.02\.\d{4}$/];
const LIVIGNO = [/PROMOZIONALE.*STAGIONE.*ALTA STAGIONE/, /JUNIOR\s+YOUTH\s+ADULTO\s+JUNIOR\s+YOUTH\s+ADULTO\s+JUNIOR\s+YOUTH\s+ADULTO/];

export const RECIPES = {
  "piani-di-bobbio": {
    season: /Tariffe Skipass inverno (20\d\d)/,
    prices: [
      { path: ["TARIFFE", "Giornaliero"] },
      { path: ["TARIFFE", "Giornaliero"], nth: 4 },
      { path: ["TARIFFE", "Giornaliero"], nth: 7 },
      { path: ["TARIFFE", /^4 ore\*?$/] },
      { path: ["TARIFFE", "2 giorni consecutivi"] },
      { path: ["Stagionali", "Stagionale"] },
    ],
  },
  "foppolo-carona": {
    season: /Skipass (20\d\d)-\d\d/,
    prices: [
      { path: [/Alta stagione\. Adulto :/] },
      { path: [/^Sab · Dom · Fest\..*Festivo\. Adulto :/] },
      { path: [/^Lun – Ven .*Feriale\. Adulto :/] },
      { path: [/Pomeridiano\. Adulto :/] },
      { path: [/Alta stagione\. Adulto :.*Junior :/] },
      { path: ["Stagionali."] },
    ],
  },
  madesimo: {
    season: /prezzi della stagione (20\d\d)/,
    prices: [
      { path: ["Alta Stagione", "1 GIORNO"] },
      { path: ["Bassa stagione", "1 GIORNO"] },
      { path: ["Alta Stagione", /^MATTINA/] },
      { path: ["Alta Stagione", "1 GIORNO"], nth: 2 },
      { path: ["Alta Stagione", "Giorni", "2"] },
      { path: ["STAGIONALE"] },
    ],
  },
  livigno: {
    pdfLink: /TARIFFE-SKIPASS-LIVIGNO[^"/]*\.pdf$/i,
    season: /TARIFFE SKIPASS LIVIGNO (20\d\d)/,
    // Nove colonne: junior, senior e adulto per le tre stagioni. La prima riga è la mezza giornata.
    prices: [
      { pdf: true, path: LIVIGNO, nth: 18 },
      { pdf: true, path: LIVIGNO, nth: 15 },
      { pdf: true, path: LIVIGNO, nth: 12 },
      { pdf: true, path: LIVIGNO, nth: 9 },
      { pdf: true, path: LIVIGNO, nth: 27 },
      { pdf: true, path: LIVIGNO, nth: 63 },
    ],
  },
  bormio: {
    pdfLink: BORMIO_PDF,
    season: BORMIO_SEASON,
    prices: [
      { path: [...BORMIO.high, "1 giorno"] },
      { path: [...BORMIO.low, "1 giorno"] },
      { path: [...BORMIO.high, "4 ore"] },
      { path: [...BORMIO.high, "1 giorno"], nth: 2 },
      { path: [...BORMIO.high, "6 giorni"] },
      BORMIO_PASS,
    ],
  },
  "santa-caterina": {
    pdfLink: BORMIO_PDF,
    season: BORMIO_SEASON,
    prices: [
      { path: [...SANTA_CATERINA.high, "1 giorno"] },
      { path: [...SANTA_CATERINA.low, "1 giorno"] },
      { path: [...SANTA_CATERINA.high, "4 ore"] },
      { path: [...SANTA_CATERINA.high, "1 giorno"], nth: 2 },
      { path: [...SANTA_CATERINA.high, "2 giorni"] },
      BORMIO_PASS,
    ],
  },
  "cima-piazzi": {
    pdfLink: BORMIO_PDF,
    season: BORMIO_SEASON,
    prices: [
      { path: [...CIMA_PIAZZI.high, "1 giorno"] },
      { path: [...CIMA_PIAZZI.low, "1 giorno"] },
      { path: [...CIMA_PIAZZI.high, "4 ore"] },
      { path: [...CIMA_PIAZZI.high, "1 giorno"], nth: 2 },
      { path: [...CIMA_PIAZZI.high, "2 giorni"] },
      BORMIO_PASS,
    ],
  },
  "ponte-di-legno-tonale": {
    season: /^Inizio stagione - \d\d\.\d\d\.(20\d\d)$/m,
    prices: [
      { path: [...TONALE_HIGH, "1"] },
      { path: [...TONALE_MID, "1"] },
      { path: [...TONALE_HIGH, "4 ore"] },
      { path: [...TONALE_HIGH, "1"], nth: 2 },
      { path: [...TONALE_HIGH, "2"] },
    ],
  },
  aprica: {
    season: /Stagione invernale (20\d\d)\/20\d\d/,
    // Ogni durata ha due prezzi: bassa e alta stagione.
    prices: [
      { path: ["Prezzo in bassa stagione Prezzo in alta stagione", "Adulto"], nth: 2 },
      { path: ["Prezzo in bassa stagione Prezzo in alta stagione", "Adulto"] },
      { path: ["Prezzo in bassa stagione Prezzo in alta stagione", /^Junior.*$/], nth: 2 },
      { path: ["Prezzo in bassa stagione Prezzo in alta stagione", "Adulto"], nth: 12 },
      { path: ["SKIPASS STAGIONALE", "PREZZO DI LISTINO", "Adulto"] },
    ],
  },
  colere: {
    season: /APERTURA \d\d? (?:NOVEMBRE|DICEMBRE) (20\d\d)/,
    prices: [
      { path: ["ALTA STAGIONE", "Giornaliero", "ADULTI"] },
      { path: ["ALTA STAGIONE", "Giornaliero", "ADULTI"], nth: 2 },
      { path: ["ALTA STAGIONE", /^ADULTI - 5 ore$/] },
      { path: ["ALTA STAGIONE", "JUNIOR"] },
      { path: ["Plurigiornaliero", "2 giorni"] },
    ],
  },
  "monte-pora": {
    season: /STAGIONE INVERNALE (20\d\d)/,
    prices: [
      { path: ["ALTA STAGIONE", "BASSA STAGIONE", "GIORNALIERO ADULTO"] },
      { path: ["ALTA STAGIONE", "BASSA STAGIONE", "GIORNALIERO ADULTO"], nth: 2 },
      { path: ["ALTA STAGIONE", "BASSA STAGIONE", "4 ORE ADULTO"] },
      { path: ["ALTA STAGIONE", "BASSA STAGIONE", "GIORNALIERO JUNIOR"] },
      { path: [/^SKIPASS VALIDI PER MONTE PORA E PRESOLANA/, "2 GIORNI"] },
      { path: [/^SKIPASS VALIDI PER MONTE PORA E PRESOLANA/, "Skipass Stagionale"] },
    ],
  },
  "passo-stelvio": {
    // D'estate la stagione è un anno solo.
    year: /Tariffe Estate\/Autunno (20\d\d)/,
    prices: [
      { path: ["Prezzo Intero adulti", "1 giorno"], nth: 2 },
      { path: [/ragazzi fino a 12 anni .*tariffa di/] },
      { path: ["Prezzo Intero adulti", "2 giorni"], nth: 2 },
      { path: ["Prezzo Intero adulti", "3 giorni"], nth: 2 },
      { path: ["Prezzo Intero adulti", "6 giorni"], nth: 2 },
    ],
  },
  lizzola: {
    season: /Skipass festivi (20\d\d)/,
    prices: [
      { path: [/^Skipass festivi/, "Intero"] },
      { path: [/^Skipass feriali/, "Intero"] },
      { path: [/^Skipass festivi/, "Intero"], nth: 2 },
      { path: [/^Skipass festivi/, "Ragazzi"] },
      { path: [/^Plurigiornalieri festivi/, "2 giorni"], nth: 3 },
      { path: [/^Stagionali 20/, "Intero", "Stagionale"], nth: 3 },
    ],
  },
  borno: {
    season: /Skipass (20\d\d)-20\d\d/,
    prices: [
      { path: ["Alta stagione", "Giornaliero"] },
      { path: ["Bassa stagione", "Giornaliero"] },
      { path: ["Alta stagione", "4 ore"] },
      { path: ["Alta stagione", "Giornaliero"], nth: 2 },
      { path: ["Alta stagione", "2 giorni"] },
      { path: ["Skipass stagionali", "Stagionale adulti"] },
    ],
  },
  maniva: {
    season: /Prezzi e tariffe (20\d\d)/,
    prices: [
      { path: ["ALTA STAGIONE", "Giornaliero"] },
      { path: ["BASSA STAGIONE", "Giornaliero"] },
      { path: ["ALTA STAGIONE", "4 Ore"] },
      { path: ["ALTA STAGIONE", "Giornaliero"], nth: 2 },
      { path: ["ALTA STAGIONE", "Due Giorni"] },
      { path: ["Stagionale", "Adulto"] },
    ],
  },
  pescegallo: {
    prices: [
      { path: ["TARIFFE", "GIORNALIERO FESTIVO"] },
      { path: ["TARIFFE", "GIORNALIERO FERIALE"] },
      { path: ["TARIFFE", "4 ORE FESTIVO"] },
      { path: ["TARIFFE", "GIORNALIERO FESTIVO"], nth: 2 },
      { path: ["STAGIONALI", "STAGIONALE"] },
    ],
  },
  "spiazzi-di-gromo": {
    season: /^dal \d\d\/\d\d\/(20\d\d)$/m,
    prices: [
      { path: ["Giornaliero Festivo", "Adulti"] },
      { path: ["Giornaliero Feriale", "Adulti"] },
      { path: ["4 ore Festivo", "Adulti"] },
      { path: ["Giornaliero Festivo", "Ragazzi"] },
      { path: ["Periodo Festivo", "Adulti"] },
      // Prima la prevendita, poi il prezzo pieno.
      { path: [/^dal \d\d\/\d\d\/20\d\d$/, "Adulti", "Adulti"] },
    ],
  },
  presolana: {
    season: /STAGIONE INVERNALE PRESOLANA (20\d\d)/,
    prices: [
      { path: [/^FESTIVO/, /^Giornaliero Adulto/] },
      { path: [/^FERIALE/, /^Giornaliero Adulto/] },
      { path: [/^FESTIVO/, /^4 ore Adulto/] },
      { path: [/^FESTIVO/, /^3 ore Adulto/] },
      { path: [/^FESTIVO/, /^Giornaliero Junior/] },
      { path: [/^FESTIVO/, /^Giornaliero Baby/] },
    ],
  },
  selvino: {
    season: /Inizio stagione invernale (20\d\d)/,
    prices: [
      { path: ["Tariffe skipass", "Skipass Giornaliero"] },
      { path: ["Tariffe skipass", "Skipass Mattiniero"] },
      { path: ["Tariffe skipass", "Skipass Pomeridiano"] },
      { path: [/^Solo tapis roulant/, "Skipass Giornaliero"] },
      { path: [/^Solo tapis roulant/, "Skipass Mattiniero e Pomeridiano"] },
    ],
  },
  "passo-forcora": {
    season: /Listino prezzi (20\d\d)/,
    prices: [
      { path: [/^Listino prezzi/, "Adulti"] },
      { path: [/^Listino prezzi/, "Adulti"], nth: 2 },
      { path: [/^Listino prezzi/, /^Ridotto ragazzi.*$/] },
      { path: [/^Listino prezzi/, /^Ridotto ragazzi.*$/], nth: 2 },
    ],
  },
  "conca-dell-alben": {
    page: "https://www.visitoltreilcolle.it/cosa-fare/impianti-risalita-zambla",
    season: /Tariffe delle stagioni (20\d\d)-\d\d/,
    prices: [
      { path: [/^Tariffe delle stagioni/, /^Sciovia .*giornaliero$/] },
      { path: [/^Tariffe delle stagioni/, /^Sciovia, mattino o pomeriggio$/] },
      { path: [/^Tariffe delle stagioni/, /^Sciovia, stagionale$/] },
      { path: [/^Tariffe delle stagioni/, /^Sciovia, stagionale$/], nth: 2 },
    ],
  },
  "piani-di-artavaggio": {
    prices: [{ path: ["Prezzo giornaliero", /^BIGLIETTO TAPIS-ROULANT$/] }],
  },
};

/** Listini in un'immagine o in un modulo: il programma non li legge, ma si accorge quando cambiano. */
export const WATCHED = {
  piazzatorre: { page: "https://www.piazzatorreskiarea.com/approfondimento/MjA/Listino-Skipass-", part: /news\/file\/[\w-]+\.(?:jpe?g|pdf)/gi },
  montecampione: { page: "https://www.visitmontecampione.it/ski-area-montecampione", part: /(?:Skipass Stagionale Montecampione|STAGIONE INVERNALE) 20\d\d\/20\d\d/g },
  schilpario: { page: "https://www.valdiscalve.it/sport-e-divertimento/skilift-paradiso/", part: /Stagione invernale 20\d\d\/\d\d/g },
};
