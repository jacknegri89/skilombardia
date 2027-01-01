import { resorts } from "@/data/resorts";
import type { Resort } from "@/data/types";
import { DEEP_CM, GOOD_FRESH_CM, isOpen, SKY_SCORE, unit } from "./finder";
import { addDays } from "./days";
import { skyLabel, skyOf, type MeteoData, type ResortMeteo } from "./meteo";
import { todayInItaly } from "./snow";

export const TASTES = { equilibrio: "un po' di tutto", neve: "neve fresca", sole: "cielo sereno" } as const;
export type Taste = keyof typeof TASTES;

/** Quanto pesano, in ordine: neve al suolo, neve fresca, cielo, vento. La somma fa 1. */
const WEIGHTS: Record<Taste, readonly [number, number, number, number]> = {
  equilibrio: [0.3, 0.2, 0.3, 0.2],
  neve: [0.25, 0.5, 0.1, 0.15],
  sole: [0.2, 0.05, 0.55, 0.2],
};
const FRESH_DAYS = 3;
/** Sotto questo vento non cambia nulla; sopra l'altro molti impianti in quota si fermano. */
const CALM_KMH = 25;
const STORM_KMH = 70;
const UNKNOWN_WIND = 0.6;
const WORTH_CM = 5;

/** Da quest'ora in poi consigliare la giornata in corso non serve più. */
const LATE_HOUR = 13;

export function firstUsefulDay(now = new Date()): string {
  const today = todayInItaly(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23" }).format(now));
  if (hour >= LATE_HOUR) {
    return addDays(today, 1);
  }
  return today;
}

export interface SkiDay {
  date: string;
  /** 0-100; null se quel giorno il comprensorio è chiuso. */
  score: number | null;
  code: number;
  max: number;
  /** Neve caduta nei tre giorni fino a quello, cm. */
  fresh: number;
  wind: number | null;
}

export interface ResortWeek {
  resort: Resort;
  days: SkiDay[];
  best: SkiDay & { score: number };
}

/** Le 72 ore già passate escono dal conto un terzo alla volta, man mano che ci si allontana da oggi. */
export function freshOn({ fresh, daily }: ResortMeteo, day: number): number {
  const past = fresh * Math.max(0, 1 - day / FRESH_DAYS);
  const coming = daily.slice(Math.max(1, day - FRESH_DAYS + 1), day + 1).reduce((sum, { snow }) => sum + snow, 0);
  return Math.round(past + coming);
}

function windScore(wind: number | null): number {
  if (wind === null) {
    return UNKNOWN_WIND;
  }
  return 1 - unit((wind - CALM_KMH) / (STORM_KMH - CALM_KMH));
}

function rateDay(resort: Resort, meteo: ResortMeteo, day: number, taste: Taste): SkiDay {
  const { date, code, max, wind = null } = meteo.daily[day]!;
  const fresh = freshOn(meteo, day);
  if (!isOpen(resort, date)) {
    return { date, score: null, code, max, fresh, wind };
  }
  const parts = [unit(meteo.depthTop / DEEP_CM), unit(fresh / GOOD_FRESH_CM), SKY_SCORE[skyOf(code)], windScore(wind)];
  const total = parts.reduce((sum, part, i) => sum + part * WEIGHTS[taste][i]!, 0);
  return { date, score: Math.round(total * 100), code, max, fresh, wind };
}

/** Ogni comprensorio aperto con i suoi giorni da `from` in poi; prima chi ha la giornata migliore. */
export function planWeek({ resorts: readings }: MeteoData, taste: Taste, from: string): ResortWeek[] {
  return resorts
    .flatMap((resort) => {
      const meteo = readings[resort.slug];
      if (!meteo) {
        return [];
      }
      const days = meteo.daily.map((_, day) => rateDay(resort, meteo, day, taste)).filter(({ date }) => date >= from);
      const best = days
        .filter((day): day is SkiDay & { score: number } => day.score !== null)
        .toSorted((a, b) => b.score - a.score || a.date.localeCompare(b.date))[0];
      if (!best) {
        return [];
      }
      return [{ resort, days, best }];
    })
    .toSorted((a, b) => b.best.score - a.best.score);
}

function windText(wind: number): string {
  if (wind < CALM_KMH) {
    return "vento debole";
  }
  return `vento fino a ${wind} km/h`;
}

export function dayReasons({ code, fresh, max, wind }: SkiDay): string[] {
  let sky = skyLabel(code).toLowerCase();
  if (skyOf(code) === "neve") {
    sky = "nevica";
  }
  const reasons = [sky, `massima ${max}° in cima`];
  if (fresh >= WORTH_CM) {
    reasons.unshift(`${fresh} cm di neve fresca`);
  }
  if (wind !== null) {
    reasons.push(windText(wind));
  }
  return reasons;
}
