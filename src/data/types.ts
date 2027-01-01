export type Province = "SO" | "BS" | "BG" | "LC" | "CO" | "VA" | "PV";

export type LatLon = readonly [lat: number, lon: number];

/** Chilometri di pista per difficoltà, come pubblicati da skiresort.it. */
export interface SlopeKm {
  total: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface Resort {
  slug: string;
  name: string;
  /** Nome breve per segnaposto, menu e titoli molto grandi. */
  short: string;
  area: string;
  province: Province;
  /** "main": tappa della linea sulla mappa. "detour": deviazione. */
  kind: "main" | "detour";
  base: LatLon;
  top: LatLon;
  /** Quote ufficiali del comprensorio, in metri. */
  min: number;
  max: number;
  /** null quando la fonte non pubblica il dato. */
  km: SlopeKm | null;
  lifts: number;
  /** Data di apertura annunciata per questa stagione (ISO). null se non trovata. */
  opening: string | null;
  status: "attivo" | "fermo" | "estivo";
}

export interface ResortStory {
  title: string;
  text: string;
}

/** Testi editoriali: un record per ogni slug in resorts.ts. */
export interface ResortContent {
  /** 2-4 parole sopra il titolo. */
  kicker: string;
  /** Frase manifesto di 4-7 parole, mostrata enorme. */
  manifesto: string;
  aboutTitle: string;
  /** Due paragrafi brevi. */
  about: readonly [string, string];
  /** Da 3 a 5 storie per i comprensori "main", da 1 a 3 per i "detour". */
  stories: readonly ResortStory[];
  /** Fonti consultate per i testi. */
  sources: readonly string[];
}

export interface ResortPhoto {
  /** Percorso pubblico, per esempio /photos/livigno-1.webp */
  src: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  /** Pagina originale su Wikimedia Commons. */
  sourceUrl: string;
}

export type PhotoMap = Record<string, ResortPhoto[]>;

/** Rilievo di un comprensorio, generato da scripts/build-terrain.mjs. */
export interface ResortTerrain {
  /** /terrain/<slug>.bin: Uint16 little endian, size x size, da nord a sud e da ovest a est. */
  file: string;
  size: number;
  /** Lato del riquadro in metri. */
  extent: number;
  minElevation: number;
  maxElevation: number;
  /** Discesa dalla cima alla base: [x, y] normalizzati 0-1 (y verso sud) e quota in metri. */
  path: [x: number, y: number, elevation: number][];
}

export interface SatellitePhoto {
  src: string;
  /** Data del passaggio di Sentinel-2 (ISO). */
  date: string;
}

/** Modello 3D di un comprensorio, generato da scripts/build-satellite.mjs. */
export interface ResortModel {
  /** /sat/<slug>.bin: Uint16 little endian in decimetri, size x size, da nord a sud e da ovest a est. */
  file: string;
  size: number;
  /** Lato del riquadro in metri. */
  extent: number;
  min: number;
  max: number;
  now: SatellitePhoto;
  before: SatellitePhoto;
  /** Discesa dalla cima alla base: [x, y] normalizzati 0-1 (y verso sud) e quota in metri. */
  path: [x: number, y: number, elevation: number][];
}
