import { PROVINCE_NAMES } from "@/data/resorts";
import type { Province, Resort } from "@/data/types";

export interface ProvinceGroup {
  province: Province;
  name: string;
  resorts: Resort[];
}

/** Raggruppa per provincia, dalla più rappresentata. */
export function groupByProvince(items: readonly Resort[]): ProvinceGroup[] {
  const groups = Object.entries(PROVINCE_NAMES).map(([province, name]) => ({
    province: province as Province,
    name,
    resorts: items.filter((resort) => resort.province === province),
  }));
  return groups.filter((group) => group.resorts.length > 0).sort((a, b) => b.resorts.length - a.resorts.length);
}
