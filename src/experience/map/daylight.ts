/** Alba e tramonto medi in Lombardia fra dicembre e gennaio. */
const DAWN = 7.8;
const DUSK = 16.8;
const TWILIGHT = 0.9;

function clockHour(iso: string | undefined): number {
  if (!iso) {
    return 12;
  }
  return Number(iso.slice(11, 13)) + Number(iso.slice(14, 16)) / 60;
}

export function isNight(iso: string | undefined): boolean {
  const hour = clockHour(iso);
  return hour < DAWN || hour >= DUSK;
}

/** 0 di notte, 1 di giorno, con alba e tramonto graduali. */
export function daylight(hour: number): number {
  const rise = (hour - (DAWN - TWILIGHT)) / (TWILIGHT * 2);
  const set = (DUSK + TWILIGHT - hour) / (TWILIGHT * 2);
  const amount = Math.min(Math.max(Math.min(rise, set), 0), 1);
  return amount * amount * (3 - 2 * amount);
}

export function daylightAt(iso: string | undefined): number {
  return daylight(clockHour(iso));
}
