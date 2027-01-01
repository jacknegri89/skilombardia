import type { Resort } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { liftsLabel } from "./text";

export interface Fact {
  value: string;
  unit: string;
  label: string;
}

/** Numeri del comprensorio nell'ordine in cui contano per chi scia. */
export function resortFacts({ km, lifts, max, min }: Resort): Fact[] {
  const facts: Fact[] = [];
  if (km) {
    facts.push({ value: formatNumber(km.total), unit: "km", label: "di piste" });
  }
  facts.push({ value: formatNumber(lifts), unit: "", label: liftsLabel(lifts) });
  facts.push({ value: formatNumber(max), unit: "m", label: "quota massima" });
  facts.push({ value: formatNumber(max - min), unit: "m", label: "di dislivello" });
  return facts;
}

export interface Difficulty {
  key: "easy" | "medium" | "hard";
  label: string;
  km: number;
  share: number;
}

export function difficulties({ km }: Resort): Difficulty[] {
  if (!km) {
    return [];
  }
  const rows = [
    { key: "easy" as const, label: "facili", km: km.easy },
    { key: "medium" as const, label: "intermedie", km: km.medium },
    { key: "hard" as const, label: "difficili", km: km.hard },
  ];
  return rows.map((row) => ({ ...row, share: row.km / km.total }));
}
