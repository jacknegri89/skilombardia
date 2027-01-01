/** Forma dei dati di /api/meteo, condivisa da server e pagine. */
export const FORECAST_HOURS = 48;
export const GRID_COLUMNS = 9;
export const GRID_ROWS = 7;

export interface HourlySeries {
  /** °C */
  temperature: number[];
  /** Codice WMO */
  code: number[];
  /** km/h */
  wind: number[];
}

export interface DailyForecast {
  date: string;
  code: number;
  min: number;
  max: number;
  /** cm di neve in quota */
  snow: number;
  /** Vento massimo in quota, km/h. Manca nelle copie offline salvate prima che il sito lo chiedesse. */
  wind?: number;
}

export interface ResortMeteo {
  top: HourlySeries;
  base: HourlySeries;
  /** Neve al suolo stimata dal modello, cm. */
  depthTop: number;
  depthBase: number;
  /** Neve caduta in quota nelle ultime 72 ore, cm. */
  fresh: number;
  /** Zero termico adesso, m. */
  freezing: number | null;
  daily: DailyForecast[];
  /** Pericolo valanghe ufficiale 1-5; null fuori dal bollettino o senza dati. */
  avalanche: number | null;
}

export interface MeteoData {
  updated: string;
  /** Ore locali ISO, dalla corrente in avanti. */
  hours: string[];
  resorts: Record<string, ResortMeteo>;
  /** Griglia sulla regione, righe da nord a sud: [ora][cella]. */
  cloud: number[][];
  rain: number[][];
  snow: number[][];
}

export type Sky = "sereno" | "poco-nuvoloso" | "coperto" | "nebbia" | "pioggia" | "neve" | "temporale";

const FROZEN: Record<number, number> = { 51: 71, 53: 71, 55: 73, 61: 71, 63: 73, 65: 75, 80: 85, 81: 85, 82: 86 };

/** Il codice del modello vale per la quota della sua cella: sotto zero, in cima, la stessa pioggia cade come neve. */
export function codeAt(code: number, temperature: number): number {
  if (temperature > 0) {
    return code;
  }
  return FROZEN[code] ?? code;
}

const LABELS: Record<Sky, string> = {
  sereno: "Sereno",
  "poco-nuvoloso": "Poco nuvoloso",
  coperto: "Coperto",
  nebbia: "Nebbia",
  pioggia: "Pioggia",
  neve: "Neve",
  temporale: "Temporale",
};

/** Codici WMO 4677, come li restituisce Open-Meteo. */
export function skyOf(code: number): Sky {
  if (code <= 1) {
    return "sereno";
  }
  if (code === 2) {
    return "poco-nuvoloso";
  }
  if (code === 3) {
    return "coperto";
  }
  if (code === 45 || code === 48) {
    return "nebbia";
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "neve";
  }
  if (code >= 95) {
    return "temporale";
  }
  return "pioggia";
}

export function skyLabel(code: number): string {
  return LABELS[skyOf(code)];
}

export const AVALANCHE_LABELS = ["", "debole", "moderato", "marcato", "forte", "molto forte"] as const;
