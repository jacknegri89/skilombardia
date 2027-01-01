import { distanceKm, resorts } from "@/data/resorts";
import { dayPrice } from "@/data/skipass";
import type { LatLon, Resort } from "@/data/types";
import { driveFrom, durationText, type Drive } from "./drive";
import { openText, type Opening, type OpeningsData } from "./openings";
import { skyLabel, skyOf, type MeteoData, type Sky } from "./meteo";

export const LEVELS = { easy: "alle prime armi", medium: "di livello medio", hard: "esperto" } as const;
export type Level = keyof typeof LEVELS;

export const WISHES = { snow: "tanta neve", sun: "sole", near: "poca strada", cheap: "spendere poco", slopes: "tante piste", open: "piste aperte oggi" } as const;
export type Wish = keyof typeof WISHES;

export interface Search {
  from: LatLon;
  /** Città con i tempi di guida già calcolati; null quando si parte dalla propria posizione. */
  city: string | null;
  level: Level;
  /** Prezzo massimo del giornaliero in euro; null senza limite. */
  budget: number | null;
  wishes: readonly Wish[];
  /** Giorno della previsione, 0 è oggi. */
  day: number;
}

export interface Match {
  resort: Resort;
  /** 0-100 */
  score: number;
  /** Linea d'aria. */
  km: number;
  drive: Drive | null;
  price: number | null;
  snow: number;
  fresh: number;
  sky: number;
  temperature: number;
  /** Aperture di oggi; null per i giorni dopo e per chi non le pubblica. */
  opening: Opening | null;
  reasons: string[];
}

export interface Finding {
  matches: Match[];
  /** Esclusi, con il motivo: chi cerca deve sapere che cosa non vede. */
  closed: number;
  overBudget: number;
  unpriced: number;
}

export const SKY_SCORE: Record<Sky, number> = { sereno: 1, "poco-nuvoloso": 0.85, coperto: 0.5, neve: 0.4, nebbia: 0.25, pioggia: 0.05, temporale: 0 };
const WISH_WEIGHT = 3;
const FAR_KM = 150;
const FAR_MINUTES = 240;
export const DEEP_CM = 120;
export const GOOD_FRESH_CM = 25;
const PRICE_RANGE = [15, 80] as const;
const MANY_KM = 60;
/** Senza listino il prezzo non premia e non punisce troppo. */
const UNKNOWN_PRICE = 0.35;
/** Chi non pubblica le aperture non va premiato né punito. */
const UNKNOWN_OPEN = 0.5;
const MANY_SLOPES = 40;
const MANY_LIFTS = 20;

export const unit = (value: number) => Math.min(1, Math.max(0, value));

/** Chilometri che contano per il livello: le proprie piste intere, le vicine a metà. */
function usableKm({ km }: Resort, level: Level): number {
  if (!km) {
    return 0;
  }
  const weights = { easy: [1, 0.3, 0], medium: [0.5, 1, 0.3], hard: [0.1, 0.7, 1.4] } as const;
  const [easy, medium, hard] = weights[level];
  return km.easy * easy + km.medium * medium + km.hard * hard;
}

export function isOpen({ status, opening }: Resort, date: string): boolean {
  if (status !== "attivo") {
    return false;
  }
  return !opening || opening <= date;
}

/** Il gestore dichiara tutto chiuso: oggi lì non si scia. */
function isShutToday({ lifts, slopes }: Opening): boolean {
  return lifts?.open === 0 || (!lifts && slopes?.open === 0);
}

/** Metà conta la quota di piste aperte, metà quante sono: 4 su 4 non vale 33 su 37. */
function openScore(opening: Opening | null): number {
  const count = opening?.slopes ?? opening?.lifts;
  if (!count) {
    return UNKNOWN_OPEN;
  }
  let many = MANY_LIFTS;
  if (opening?.slopes) {
    many = MANY_SLOPES;
  }
  return (count.open / count.total) * 0.5 + Math.sqrt(unit(count.open / many)) * 0.5;
}

function priceScore(price: number | null): number {
  if (price === null) {
    return UNKNOWN_PRICE;
  }
  return 1 - unit((price - PRICE_RANGE[0]) / (PRICE_RANGE[1] - PRICE_RANGE[0]));
}

function nearScore(km: number, drive: Drive | null): number {
  if (drive) {
    return 1 - unit(drive.minutes / FAR_MINUTES);
  }
  return 1 - unit(km / FAR_KM);
}

function roadText(km: number, drive: Drive | null): string {
  if (!drive) {
    return `${Math.round(km)} km in linea d'aria`;
  }
  if (drive.to) {
    return `${durationText(drive.minutes)} d'auto fino a ${drive.to}`;
  }
  return `${durationText(drive.minutes)} d'auto`;
}

export function findResorts(meteo: MeteoData, search: Search, openings: OpeningsData | null = null): Finding {
  const finding: Finding = { matches: [], closed: 0, overBudget: 0, unpriced: 0 };
  for (const resort of resorts) {
    const local = meteo.resorts[resort.slug];
    const forecast = local?.daily[search.day];
    if (!local || !forecast || !isOpen(resort, forecast.date)) {
      finding.closed += 1;
      continue;
    }
    let opening: Opening | null = null;
    if (search.day === 0) {
      opening = openings?.resorts[resort.slug] ?? null;
    }
    if (opening && isShutToday(opening)) {
      finding.closed += 1;
      continue;
    }
    const price = dayPrice(resort.slug);
    if (search.budget !== null && price === null) {
      finding.unpriced += 1;
      continue;
    }
    if (search.budget !== null && price !== null && price > search.budget) {
      finding.overBudget += 1;
      continue;
    }
    finding.matches.push(rate(resort, search, price, { depth: local.depthTop, recent: local.fresh, daily: local.daily, opening }));
  }
  finding.matches.sort((a, b) => b.score - a.score);
  return finding;
}

interface Conditions {
  depth: number;
  recent: number;
  opening: Opening | null;
  daily: MeteoData["resorts"][string]["daily"];
}

function rate(resort: Resort, { from, city, level, wishes, day }: Search, price: number | null, { depth, recent, daily, opening }: Conditions): Match {
  const forecast = daily[day]!;
  // Oggi è già nelle ultime 72 ore: si aggiungono solo i giorni che mancano.
  const coming = daily.slice(1, day + 1).reduce((sum, { snow }) => sum + snow, 0);
  const fresh = recent + coming;
  const km = distanceKm(from, resort.base);
  const drive = driveFrom(city, resort.slug);
  const usable = usableKm(resort, level);
  const parts: Parts = {
    snow: unit(depth / DEEP_CM) * 0.65 + unit(fresh / GOOD_FRESH_CM) * 0.35,
    sun: SKY_SCORE[skyOf(forecast.code)],
    near: nearScore(km, drive),
    cheap: priceScore(price),
    slopes: Math.sqrt(unit(usable / MANY_KM)),
  };
  // Le aperture di oggi non dicono niente dei giorni dopo.
  if (day === 0) {
    parts.open = openScore(opening);
  }
  let total = 0;
  let weights = 0;
  for (const wish of Object.keys(parts) as Wish[]) {
    let weight = 1;
    if (wishes.includes(wish)) {
      weight = WISH_WEIGHT;
    }
    total += (parts[wish] ?? 0) * weight;
    weights += weight;
  }
  return {
    resort,
    score: Math.round((total / weights) * 100),
    km,
    drive,
    price,
    snow: depth,
    fresh,
    sky: forecast.code,
    temperature: forecast.max,
    opening,
    reasons: reasonsFor(parts, { depth, fresh, km, drive, usable, sky: forecast.code, level, opening }),
  };
}

/** La voce sulle aperture c'è solo per oggi. */
type Parts = Record<Exclude<Wish, "open">, number> & { open?: number };

interface Facts {
  opening: Opening | null;
  depth: number;
  fresh: number;
  km: number;
  drive: Drive | null;
  usable: number;
  sky: number;
  level: Level;
}

function reasonsFor(parts: Parts, { depth, fresh, km, drive, usable, sky, level, opening }: Facts): string[] {
  let open = "";
  if (opening) {
    open = `oggi aperti ${openText(opening)}`;
  }
  const texts: Record<Wish, string> = {
    open,
    snow: `${depth} cm di neve in cima, ${fresh} cm freschi`,
    sun: `${skyLabel(sky).toLowerCase()} in quota`,
    near: roadText(km, drive),
    cheap: "giornaliero fra i più economici",
    slopes: `${Math.round(usable)} km adatti a chi è ${LEVELS[level]}`,
  };
  const value = (wish: Wish) => parts[wish] ?? 0;
  const known = (wish: Wish) => wish !== "open" || opening !== null;
  return (Object.keys(parts) as Wish[])
    .filter((wish) => value(wish) >= 0.5 && known(wish))
    .toSorted((a, b) => value(b) - value(a))
    .slice(0, 3)
    .map((wish) => texts[wish]);
}
