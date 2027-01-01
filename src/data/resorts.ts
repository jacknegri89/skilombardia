import type { LatLon, Province, Resort, SlopeKm } from "./types";

/*
 * Numeri di piste, impianti e quote: skiresort.it, elenco Lombardia (31/12/2026).
 * Date di apertura: panoramamontagna.com/sci/regioni/lombardia (31/12/2026).
 * Le coordinate sono indicative: gli script le agganciano al rilievo reale.
 */

function km(total: number, easy: number, medium: number, hard: number): SlopeKm {
  return { total, easy, medium, hard };
}

type Row = [
  slug: string, name: string, short: string, area: string, province: Province,
  base: LatLon, top: LatLon, min: number, max: number,
  km: SlopeKm | null, lifts: number, opening: string | null,
];

/** Ordine delle tappe lungo la linea della mappa. */
const MAIN: Row[] = [
  ["piani-di-bobbio", "Piani di Bobbio – Valtorta", "Bobbio", "Valsassina", "LC", [45.966, 9.487], [45.975, 9.5], 1340, 1950, km(35, 15, 10, 10), 12, "2026-12-04"],
  ["foppolo-carona", "Belmont – Foppolo Carona", "Foppolo", "Alta Val Brembana", "BG", [46.043, 9.757], [46.036, 9.782], 1636, 2170, km(19, 4.4, 12, 2.6), 8, "2026-12-19"],
  ["madesimo", "Skiarea Valchiavenna – Madesimo", "Madesimo", "Valle Spluga", "SO", [46.437, 9.357], [46.419, 9.386], 1550, 2948, km(36, 12, 19, 5), 10, "2026-11-27"],
  ["valmalenco", "Valmalenco – Alpe Palù", "Valmalenco", "Valmalenco", "SO", [46.295, 9.848], [46.29, 9.877], 1527, 2353, km(21.3, 4.1, 12.1, 5.1), 9, "2026-11-27"],
  ["livigno", "Livigno", "Livigno", "Alta Valtellina", "SO", [46.537, 10.133], [46.499, 10.092], 1816, 2798, km(115, 32, 63, 20), 32, "2026-11-28"],
  ["bormio", "Bormio – Cima Bianca", "Bormio", "Alta Valtellina", "SO", [46.463, 10.374], [46.423, 10.389], 1200, 3017, km(50, 16, 22, 12), 12, "2026-12-04"],
  ["santa-caterina", "Santa Caterina Valfurva", "Santa Caterina", "Valfurva", "SO", [46.413, 10.498], [46.402, 10.456], 1722, 2880, km(20.5, 1.4, 15.5, 3.6), 9, "2026-12-04"],
  ["ponte-di-legno-tonale", "Ponte di Legno – Tonale", "Ponte di Legno", "Alta Valle Camonica", "BS", [46.249, 10.472], [46.226, 10.59], 1121, 3000, km(100, 24, 60, 16), 29, "2026-12-04"],
  ["aprica", "Aprica", "Aprica", "Valtellina", "SO", [46.153, 10.151], [46.121, 10.146], 1162, 2270, km(50, 26.9, 15.4, 7.7), 16, "2026-11-28"],
  ["colere", "Colere", "Colere", "Val di Scalve", "BG", [45.976, 10.085], [45.958, 10.043], 1060, 2178, km(21.3, 0.1, 11.7, 9.5), 5, "2026-12-04"],
  ["monte-pora", "Monte Pora", "Monte Pora", "Val Seriana", "BG", [45.891, 10.103], [45.885, 10.113], 1387, 1880, km(14, 4.8, 8.6, 0.6), 7, "2026-12-04"],
  ["montecampione", "Montecampione", "Montecampione", "Valle Camonica", "BS", [45.847, 10.216], [45.817, 10.23], 1149, 1841, km(30, 3.7, 21, 5.3), 10, "2026-12-05"],
];

const DETOUR: Row[] = [
  ["cima-piazzi", "Cima Piazzi – San Colombano", "Cima Piazzi", "Valdidentro", "SO", [46.487, 10.292], [46.46, 10.305], 1342, 2360, km(19.6, 1.6, 17.2, 0.8), 10, "2026-12-19"],
  ["passo-stelvio", "Passo dello Stelvio", "Stelvio", "Parco dello Stelvio", "SO", [46.528, 10.453], [46.507, 10.433], 2760, 3450, km(9, 8, 1, 0), 6, null],
  ["lizzola", "Lizzola", "Lizzola", "Alta Val Seriana", "BG", [46.022, 10.032], [46.008, 10.056], 1262, 2028, km(20, 2, 18, 0), 5, "2026-12-19"],
  ["borno", "Borno – Monte Altissimo", "Borno", "Valle Camonica", "BS", [45.943, 10.198], [45.922, 10.18], 956, 1694, km(12.8, 0.5, 9.2, 3.1), 6, "2026-12-05"],
  ["piazzatorre", "Piazzatorre", "Piazzatorre", "Alta Val Brembana", "BG", [45.993, 9.692], [45.98, 9.708], 1110, 1780, km(4.2, 1.5, 2, 0.7), 2, "2026-12-26"],
  ["teglio", "Alpe Teglio – Prato Valentino", "Teglio", "Valtellina", "SO", [46.196, 10.057], [46.213, 10.05], 1690, 2340, km(9, 3, 6, 0), 2, null],
  ["bagolino", "Bagolino – Gaver", "Gaver", "Valle Sabbia", "BS", [45.918, 10.438], [45.925, 10.425], 1458, 2092, km(15, 3, 10, 2), 6, null],
  ["maniva", "Passo Maniva", "Maniva", "Val Trompia", "BS", [45.829, 10.39], [45.837, 10.4], 1511, 2088, km(20, 13.5, 5, 1.5), 7, "2026-12-05"],
  ["pescegallo", "Pescegallo – Valgerola", "Pescegallo", "Valgerola", "SO", [46.042, 9.553], [46.03, 9.56], 1450, 2000, km(9.6, 4.6, 2, 3), 4, "2026-12-05"],
  ["spiazzi-di-gromo", "Spiazzi di Gromo", "Spiazzi", "Alta Val Seriana", "BG", [45.946, 9.96], [45.935, 9.975], 1156, 1705, km(15, 1, 12, 2), 4, "2026-12-26"],
  ["san-simone", "San Simone", "San Simone", "Alta Val Brembana", "BG", [46.047, 9.72], [46.036, 9.7], 1668, 2100, km(10.5, 2, 5, 3.5), 6, null],
  ["pian-del-poggio", "Pian del Poggio – Monte Chiappo", "Pian del Poggio", "Oltrepò Pavese", "PV", [44.699, 9.196], [44.685, 9.2], 1337, 1695, km(2.5, 2, 0.5, 0), 1, null],
  ["val-palot", "Val Palot", "Val Palot", "Sebino", "BS", [45.79, 10.15], [45.785, 10.165], 1060, 1350, km(3, 3, 0, 0), 2, null],
  ["pian-delle-betulle", "Pian delle Betulle", "Betulle", "Valsassina", "LC", [46.033, 9.39], [46.042, 9.401], 1550, 1801, km(2.6, 0.2, 2, 0.4), 4, null],
  ["monte-poieto", "Monte Poieto – Aviatico", "Poieto", "Val Seriana", "BG", [45.799, 9.77], [45.795, 9.78], 1197, 1375, km(1.7, 1.1, 0.6, 0), 2, null],
  ["presolana", "Passo della Presolana", "Presolana", "Val Seriana", "BG", [45.923, 10.09], [45.918, 10.098], 1194, 1368, km(1.4, 0.8, 0.6, 0), 4, null],
  ["selvino", "Selvino – Monte Purito", "Selvino", "Val Seriana", "BG", [45.782, 9.754], [45.787, 9.76], 946, 1111, km(1.1, 0.1, 1, 0), 3, "2026-12-05"],
  ["passo-forcora", "Passo Forcora – Monte Cadrigna", "Forcora", "Val Veddasca", "VA", [46.06, 8.765], [46.065, 8.76], 1179, 1304, km(1, 1, 0, 0), 1, null],
  ["schilpario", "Schilpario", "Schilpario", "Val di Scalve", "BG", [46.011, 10.156], [46.015, 10.165], 1135, 1254, km(0.7, 0.7, 0, 0), 1, null],
  ["lanzo-intelvi", "Lanzo d'Intelvi – Sighignola", "Lanzo", "Valle d'Intelvi", "CO", [45.978, 9.007], [45.965, 8.995], 1087, 1199, km(1, 1, 0, 0), 2, null],
  ["alpe-cainallo", "Alpe Cainallo", "Cainallo", "Esino Lario", "LC", [45.953, 9.362], [45.955, 9.37], 1245, 1332, null, 2, null],
  ["conca-dell-alben", "Conca dell'Alben", "Alben", "Val Serina", "BG", [45.883, 9.782], [45.878, 9.785], 1345, 1420, km(1, 0, 1, 0), 1, null],
  ["piani-di-artavaggio", "Piani di Artavaggio", "Artavaggio", "Valsassina", "LC", [45.932, 9.53], [45.936, 9.535], 1625, 1644, km(0.5, 0.5, 0, 0), 5, null],
];

/** Fermi secondo skiresort.it; val-palot e teglio secondo le fonti citate in content.ts. */
const STOPPED = new Set(["bagolino", "san-simone", "alpe-cainallo", "val-palot", "teglio", "monte-poieto"]);

function statusOf(slug: string): Resort["status"] {
  if (STOPPED.has(slug)) {
    return "fermo";
  }
  if (slug === "passo-stelvio") {
    return "estivo";
  }
  return "attivo";
}

function toResort(kind: Resort["kind"]) {
  return (row: Row): Resort => {
    const [slug, name, short, area, province, base, top, min, max, slopes, lifts, opening] = row;
    return { slug, name, short, area, province, kind, base, top, min, max, km: slopes, lifts, opening, status: statusOf(slug) };
  };
}

export const mainResorts: readonly Resort[] = MAIN.map(toResort("main"));
export const detourResorts: readonly Resort[] = DETOUR.map(toResort("detour"));
export const resorts: readonly Resort[] = [...mainResorts, ...detourResorts];

const bySlug = new Map(resorts.map((resort) => [resort.slug, resort]));

export function getResort(slug: string): Resort | undefined {
  return bySlug.get(slug);
}

/** Tappa precedente e successiva, ad anello su tutti i comprensori. */
export function getNeighbours(slug: string): { prev: Resort; next: Resort } | null {
  const index = resorts.findIndex((resort) => resort.slug === slug);
  const prev = resorts.at(index - 1);
  const next = resorts[(index + 1) % resorts.length];
  if (index === -1 || !prev || !next) {
    return null;
  }
  return { prev, next };
}

const EARTH_RADIUS_KM = 6371;

export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Comprensori più vicini in linea d'aria. */
export function getNearby(slug: string, count = 3): { resort: Resort; km: number }[] {
  const origin = getResort(slug);
  if (!origin) {
    return [];
  }
  return resorts
    .filter((resort) => resort.slug !== slug)
    .map((resort) => ({ resort, km: distanceKm(origin.base, resort.base) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
}

export const PROVINCE_NAMES: Record<Province, string> = {
  SO: "Sondrio", BS: "Brescia", BG: "Bergamo", LC: "Lecco", CO: "Como", VA: "Varese", PV: "Pavia",
};
