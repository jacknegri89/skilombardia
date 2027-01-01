import { formatNumber } from "@/lib/format";

export function liftsLabel(count: number): string {
  if (count === 1) {
    return "impianto";
  }
  return "impianti";
}

/** Distanza leggibile: sotto i 10 km serve il decimale, oltre no. */
export function distanceLabel(km: number): string {
  if (km < 10) {
    return `${formatNumber(Math.round(km * 10) / 10)} km`;
  }
  return `${formatNumber(Math.round(km))} km`;
}
