import { resorts } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import type { Resort } from "@/data/types";

export const CROWDS = { festivi: "nei festivi", misti: "quando capita", feriali: "nei feriali" } as const;
export type Crowd = keyof typeof CROWDS;

export interface SeasonOffer {
  resort: Resort;
  /** Stagionale adulto a prezzo pieno: residenti e promozioni restano fuori. */
  season: number;
  /** Come lo chiama il listino, per esempio "Stagionale adulto Bormio Skipass". */
  label: string;
  /** Giornaliero adulto meno caro e più caro del listino; null se il gestore non lo pubblica. */
  day: { low: number; high: number } | null;
}

export interface SeasonVerdict extends SeasonOffer {
  day: { low: number; high: number };
  /** Prezzo di una giornata nei giorni scelti. */
  price: number;
  /** Da questa giornata in poi lo stagionale costa quanto i giornalieri, o meno. */
  breakEven: number;
  /** Quanto si risparmia con lo stagionale; negativo se costa di più. */
  saving: number;
}

export const seasonOffers: readonly SeasonOffer[] = resorts.flatMap((resort) => {
  const { prices } = getSkipass(resort.slug);
  const season = prices.filter(({ kind }) => kind === "stagionale").toSorted((a, b) => b.euro - a.euro)[0];
  const days = prices.filter(({ kind }) => kind === "giornaliero").map(({ euro }) => euro);
  if (!season) {
    return [];
  }
  let day: SeasonOffer["day"] = null;
  if (days.length > 0) {
    day = { low: Math.min(...days), high: Math.max(...days) };
  }
  return [{ resort, season: season.euro, label: season.label, day }];
});

function priceOf({ low, high }: { low: number; high: number }, crowd: Crowd): number {
  if (crowd === "festivi") {
    return high;
  }
  if (crowd === "feriali") {
    return low;
  }
  return (low + high) / 2;
}

/** Prima dove lo stagionale fa risparmiare di più. */
export function judgeSeason(days: number, crowd: Crowd): SeasonVerdict[] {
  return seasonOffers
    .flatMap((offer) => {
      if (!offer.day) {
        return [];
      }
      const price = priceOf(offer.day, crowd);
      return [{ ...offer, day: offer.day, price, breakEven: Math.ceil(offer.season / price), saving: Math.round(days * price - offer.season) }];
    })
    .toSorted((a, b) => b.saving - a.saving);
}
