import "server-only";
import meta from "@/data/region-terrain.json";
import avalancheRegions from "@/data/avalanche-regions.json";
import { resorts } from "@/data/resorts";
import { codeAt, FORECAST_HOURS, GRID_COLUMNS, GRID_ROWS, type DailyForecast, type HourlySeries, type MeteoData, type ResortMeteo } from "@/lib/meteo";

const FORECAST = "https://api.open-meteo.com/v1/forecast";
const BULLETIN = "https://static.avalanche.report/eaws_bulletins";
const REFRESH_SECONDS = 3600;
const TIMEOUT_MS = 12_000;
const FRESH_WINDOW = 72;
const ZONE = "Europe/Rome";

interface Point {
  lat: number;
  lon: number;
  elevation?: number;
}

type Values = (number | null)[];

interface Forecast {
  hourly: { time: string[] } & Record<string, Values | string[]>;
  daily?: { time: string[] } & Record<string, Values | string[]>;
}

async function requestJson(url: string, fresh = false): Promise<unknown> {
  const caching: RequestInit = {};
  if (fresh) {
    caching.cache = "no-store";
  } else {
    caching.next = { revalidate: REFRESH_SECONDS };
  }
  const response = await fetch(url, { ...caching, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} da ${new URL(url).host}`);
  }
  return response.json();
}

async function forecast(points: Point[], params: Record<string, string>, fresh: boolean): Promise<Forecast[]> {
  const query = new URLSearchParams({
    latitude: points.map(({ lat }) => lat.toFixed(3)).join(","),
    longitude: points.map(({ lon }) => lon.toFixed(3)).join(","),
    timezone: ZONE,
    ...params,
  });
  if (points.every(({ elevation }) => elevation !== undefined)) {
    query.set("elevation", points.map(({ elevation }) => elevation).join(","));
  }
  const result = await requestJson(`${FORECAST}?${query}`, fresh);
  if (!Array.isArray(result) || result.length !== points.length) {
    throw new Error("Risposta meteo incompleta");
  }
  return result as Forecast[];
}

/** Ora locale italiana nel formato di Open-Meteo: 2026-12-31T11:00 */
function currentHour(): string {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, dateStyle: "short", timeStyle: "short" }).format(new Date());
  return `${parts.slice(0, 10)}T${parts.slice(11, 13)}:00`;
}

function series(source: Forecast, key: string): number[] {
  return ((source.hourly[key] ?? []) as Values).map((value) => value ?? 0);
}

function hourly(source: Forecast, start: number): HourlySeries {
  const cut = (key: string) => series(source, key).slice(start, start + FORECAST_HOURS);
  const temperature = cut("temperature_2m").map((value) => Math.round(value));
  return {
    temperature,
    code: cut("weather_code").map((code, i) => codeAt(code, temperature[i] ?? 0)),
    wind: cut("wind_speed_10m").map((value) => Math.round(value)),
  };
}

function dailyOf(source: Forecast, today: string): DailyForecast[] {
  const { daily } = source;
  if (!daily) {
    return [];
  }
  const at = (key: string, i: number) => Number((daily[key] as Values)[i] ?? 0);
  return daily.time
    .map((date, i) => ({
      date,
      code: codeAt(at("weather_code", i), Math.round(at("temperature_2m_max", i))),
      min: Math.round(at("temperature_2m_min", i)),
      max: Math.round(at("temperature_2m_max", i)),
      snow: Math.round(at("snowfall_sum", i)),
      wind: Math.round(at("wind_speed_10m_max", i)),
    }))
    .filter(({ date }) => date >= today);
}

/** Bollettino ufficiale: se quello di oggi non c'è ancora, il sito mostra solo l'assenza del dato. */
async function avalancheRatings(today: string): Promise<Record<string, number>> {
  try {
    const { maxDangerRatings } = (await requestJson(`${BULLETIN}/${today}/${today}-IT-25.ratings.json`)) as { maxDangerRatings?: Record<string, number> };
    return maxDangerRatings ?? {};
  } catch {
    return {};
  }
}

function gridPoints(): Point[] {
  const { west, east, south, north } = meta.bounds;
  return Array.from({ length: GRID_COLUMNS * GRID_ROWS }, (_, i) => ({
    lon: west + ((i % GRID_COLUMNS) / (GRID_COLUMNS - 1)) * (east - west),
    lat: north - (Math.floor(i / GRID_COLUMNS) / (GRID_ROWS - 1)) * (north - south),
  }));
}

/** `fresh` salta la copia in memoria: serve a chi controlla la neve quando il sito è rimasto senza visite. */
export async function loadMeteo({ fresh = false } = {}): Promise<MeteoData> {
  const now = currentHour();
  const today = now.slice(0, 10);
  const places: Point[] = resorts.flatMap(({ top, base, max, min }) => [
    { lat: top[0], lon: top[1], elevation: max },
    { lat: base[0], lon: base[1], elevation: min },
  ]);
  const [local, grid, ratings] = await Promise.all([
    forecast(places, {
      hourly: "temperature_2m,weather_code,wind_speed_10m,snowfall,snow_depth,freezing_level_height",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max",
      past_days: "3",
      forecast_days: "7",
    }, fresh),
    forecast(gridPoints(), { hourly: "cloud_cover,rain,showers,snowfall", forecast_days: "3" }, fresh),
    avalancheRatings(today),
  ]);

  const start = Math.max(0, local[0]!.hourly.time.indexOf(now));
  const gridStart = Math.max(0, grid[0]!.hourly.time.indexOf(now));
  const depth = (source: Forecast) => Math.round((series(source, "snow_depth")[start] ?? 0) * 100);
  const regions = avalancheRegions as Record<string, string | null>;

  const entries = resorts.map(({ slug }, i): [string, ResortMeteo] => {
    const top = local[i * 2]!;
    const base = local[i * 2 + 1]!;
    const fallen = series(top, "snowfall").slice(Math.max(0, start - FRESH_WINDOW), start + 1);
    return [
      slug,
      {
        top: hourly(top, start),
        base: hourly(base, start),
        depthTop: depth(top),
        depthBase: depth(base),
        fresh: Math.round(fallen.reduce((sum, value) => sum + value, 0)),
        freezing: Math.round(series(top, "freezing_level_height")[start] ?? 0) || null,
        daily: dailyOf(top, today),
        avalanche: ratings[regions[slug] ?? ""] ?? null,
      },
    ];
  });

  const byHour = (pick: (source: Forecast, hour: number) => number) =>
    Array.from({ length: FORECAST_HOURS }, (_, hour) => grid.map((source) => Number(pick(source, gridStart + hour).toFixed(2))));

  return {
    updated: new Date().toISOString(),
    hours: local[0]!.hourly.time.slice(start, start + FORECAST_HOURS),
    resorts: Object.fromEntries(entries),
    cloud: byHour((source, hour) => (series(source, "cloud_cover")[hour] ?? 0) / 100),
    rain: byHour((source, hour) => (series(source, "rain")[hour] ?? 0) + (series(source, "showers")[hour] ?? 0)),
    snow: byHour((source, hour) => series(source, "snowfall")[hour] ?? 0),
  };
}
