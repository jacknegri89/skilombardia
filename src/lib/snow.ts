import type { MeteoData, ResortMeteo } from "./meteo";

/** Centimetri da cui una nevicata merita un avviso: li sceglie chi lo riceve. */
export const THRESHOLDS = [5, 10, 20] as const;
export type Threshold = (typeof THRESHOLDS)[number];
/** Soglia di chi non ha scelto. */
export const ALERT_CM: Threshold = 10;
const DAYS_AHEAD = 3;

const weekday = new Intl.DateTimeFormat("it-IT", { weekday: "long", timeZone: "UTC" });

export interface SnowAlert {
  slug: string;
  cm: number;
  /** "attesa" nei prossimi giorni, "caduta" nelle ultime 72 ore. */
  kind: "attesa" | "caduta";
  /** Ultimo giorno di neve prevista, per esempio "sabato"; vuoto se è già caduta. */
  until: string;
}

export function todayInItaly(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", dateStyle: "short" }).format(now);
}

export function snowAlert(slug: string, { daily, fresh }: ResortMeteo, today: string, from: Threshold): SnowAlert | null {
  const coming = daily.filter(({ date }) => date >= today).slice(0, DAYS_AHEAD);
  const expected = Math.round(coming.reduce((sum, { snow }) => sum + snow, 0));
  const last = coming.findLast(({ snow }) => snow > 0);
  if (last && expected >= from) {
    return { slug, cm: expected, kind: "attesa", until: weekday.format(new Date(`${last.date}T00:00:00Z`)) };
  }
  if (coming.length > 0 && fresh >= from) {
    return { slug, cm: fresh, kind: "caduta", until: "" };
  }
  return null;
}

/** Avvisi sui comprensori seguiti, dalla nevicata più abbondante. */
export function snowAlerts(slugs: readonly string[], data: MeteoData, today: string, from: Threshold): SnowAlert[] {
  return slugs
    .flatMap((slug) => {
      const meteo = data.resorts[slug];
      return (meteo && snowAlert(slug, meteo, today, from)) ?? [];
    })
    .toSorted((a, b) => b.cm - a.cm);
}

export function alertText({ cm, kind, until }: SnowAlert): string {
  if (kind === "caduta") {
    return `${cm} cm caduti negli ultimi 3 giorni`;
  }
  return `${cm} cm in arrivo entro ${until}`;
}

/** Cambia ogni giorno e quando nevica su un altro preferito: chiuso l'avviso, non torna prima. */
export function alertKey(alerts: readonly SnowAlert[], today: string): string {
  return [today, ...alerts.map(({ slug }) => slug).toSorted()].join(" ");
}
