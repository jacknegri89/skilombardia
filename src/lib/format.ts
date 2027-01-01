const number = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, useGrouping: "always" });
const date = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function formatNumber(value: number): string {
  return number.format(value);
}

export function formatDate(iso: string): string {
  return date.format(new Date(`${iso}T00:00:00Z`));
}
