import {
  parseAprica, parseBobbio, parseBormio, parseBorno, parseColere, parseLivigno, parseLizzola, parseMadesimo, parseManiva, parseMontecampione, parseMontePora,
  parsePescegallo, parsePiazzatorre, parseSantaCaterina, parseTonale, type Parsed,
} from "./parse";

export interface OpeningSource {
  url: string;
  parse: (html: string) => Parsed;
  /** Quando il gestore pubblica una voce sola: l'altra non va segnalata come mancante. */
  only?: "lifts" | "slopes";
}

const BORMIO_PAGE = "https://www.bormioski.eu/info-impianti-e-piste/";

/** Gestori che pubblicano le aperture in una pagina leggibile. Chi manca resta con il solo collegamento al suo sito. */
export const SOURCES: Record<string, OpeningSource> = {
  "piani-di-bobbio": { url: "https://pianidibobbio.com/it/", parse: parseBobbio },
  madesimo: { url: "https://www.skiareavalchiavenna.it/", parse: parseMadesimo },
  livigno: { url: "https://www.skipasslivigno.com/it/impianti-e-piste/", parse: parseLivigno, only: "lifts" },
  bormio: { url: BORMIO_PAGE, parse: (html) => parseBormio(html, "Bormio", "Bormio") },
  "cima-piazzi": { url: BORMIO_PAGE, parse: (html) => parseBormio(html, "Cima Piazzi-San Colombano", "S. Colombano") },
  "santa-caterina": { url: "https://www.santacaterinaimpianti.it/apertura-impianti-e-piste/", parse: parseSantaCaterina },
  aprica: { url: "https://www.apricaonline.com/it/situazione-neve-e-piste", parse: parseAprica },
  "ponte-di-legno-tonale": { url: "https://www.pontedilegnotonale.com/it/", parse: parseTonale },
  colere: { url: "https://www.colere.it/impianti", parse: parseColere },
  "monte-pora": { url: "https://www.montepora.com/impianti/", parse: parseMontePora },
  borno: { url: "https://www.bornomontealtissimo.it/esplora-borno-monte-altissimo/situazione-piste", parse: parseBorno, only: "slopes" },
  montecampione: { url: "https://www.visitmontecampione.it/ski-area-montecampione", parse: parseMontecampione },
  lizzola: { url: "https://nuovalizzola.it/impianti-sciistici-bergamo/", parse: parseLizzola },
  maniva: { url: "https://www.manivaski.it/ski-area/piste-impianti/index.php?season=winter", parse: parseManiva },
  pescegallo: { url: "https://www.pescegallovalgerola.it/fupes/servizi/servizi-utili/impianti-fupes/", parse: parsePescegallo },
  piazzatorre: { url: "https://www.piazzatorreskiarea.com/piste_impianti.php", parse: parsePiazzatorre },
};
