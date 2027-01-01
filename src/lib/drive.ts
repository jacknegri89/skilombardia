import times from "@/data/drive-times.json";

export interface Drive {
  minutes: number;
  km: number;
  /** Paese da cui parte la funivia, quando alle piste non si arriva in auto. */
  to: string | null;
}

const table = times as Record<string, { to: string | null; from: Record<string, { minutes: number; km: number } | undefined> } | undefined>;

/** Tempo senza traffico, evitando i valichi chiusi d'inverno; null se la strada non c'è. */
export function driveFrom(city: string | null, slug: string): Drive | null {
  const entry = table[slug];
  const leg = entry?.from[city ?? ""];
  if (!entry || !leg) {
    return null;
  }
  return { ...leg, to: entry.to };
}

export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  if (rest === 0) {
    return `${hours} h`;
  }
  return `${hours} h ${rest} min`;
}
