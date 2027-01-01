const longDay = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("it-IT", { weekday: "short", timeZone: "UTC" });

const atMidnight = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** "sabato 3 gennaio" */
export function longDate(iso: string): string {
  return longDay.format(atMidnight(iso));
}

/** "sab 3" */
export function shortDate(iso: string): string {
  return `${shortDay.format(atMidnight(iso))} ${atMidnight(iso).getUTCDate()}`;
}

export function addDays(iso: string, days: number): string {
  const date = atMidnight(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((atMidnight(to).getTime() - atMidnight(from).getTime()) / 86_400_000);
}

/** Vero solo per una data che esiste davvero: 2027-02-30 non passa. */
export function isDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(atMidnight(text).getTime()) && addDays(text, 0) === text;
}
