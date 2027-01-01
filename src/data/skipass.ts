import data from "./skipass.json";

export type PriceKind = "giornaliero" | "mezza-giornata" | "promozione" | "ridotto" | "plurigiornaliero" | "stagionale";

export interface SkipassPrice {
  label: string;
  euro: number;
  kind: PriceKind;
}

export interface Webcam {
  name: string;
  pageUrl: string | null;
  /** Fotogramma pubblicato dal gestore, letto direttamente dal suo server. */
  imageUrl: string | null;
  /** Lettore incorporabile del gestore. */
  embedUrl: string | null;
}

export interface Skipass {
  website: string | null;
  /** Negozio online ufficiale; null quando si compra solo in biglietteria. */
  buyUrl: string | null;
  ticketsUrl: string | null;
  statusUrl: string | null;
  /** Stagione del listino, per esempio "2026/27". */
  season: string | null;
  /** Vero se online il prezzo cambia di giorno in giorno. */
  dynamic: boolean;
  prices: SkipassPrice[];
  pricesSource: string | null;
  webcams: Webcam[];
  note: string | null;
}

/** Giorno in cui listini, negozi e webcam sono stati controllati. */
export const SKIPASS_CHECKED = "2026-12-31";

const skipass = data as Record<string, Skipass>;

export function getSkipass(slug: string): Skipass {
  const found = skipass[slug];
  if (!found) {
    throw new Error(`Dati skipass mancanti: ${slug}`);
  }
  return found;
}

/** Giornaliero adulto più caro del listino: è quello dei giorni di festa. Le promozioni restano fuori: falserebbero i confronti. */
export function dayPrice(slug: string): number | null {
  const daily = getSkipass(slug).prices.filter(({ kind }) => kind === "giornaliero").map(({ euro }) => euro);
  if (daily.length === 0) {
    return null;
  }
  return Math.max(...daily);
}

export interface BuyLink {
  href: string;
  label: string;
  /** "negozio": acquisto online. "biglietteria": solo listino e cassa. */
  kind: "negozio" | "biglietteria";
}

/** Il passo più vicino all'acquisto che il gestore mette a disposizione. */
export function buyLink(slug: string): BuyLink | null {
  const { buyUrl, ticketsUrl } = getSkipass(slug);
  if (buyUrl) {
    return { href: buyUrl, label: "Compra lo skipass", kind: "negozio" };
  }
  if (ticketsUrl) {
    return { href: ticketsUrl, label: "Listino e biglietteria", kind: "biglietteria" };
  }
  return null;
}

export function formatEuro(value: number): string {
  let digits = 0;
  if (!Number.isInteger(value)) {
    digits = 2;
  }
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}
