import { ClampToEdgeWrapping, DataTexture, LinearFilter, RGBAFormat } from "three";
import { GRID_COLUMNS, GRID_ROWS, type MeteoData } from "@/lib/meteo";

/** mm/h e cm/h che corrispondono all'intensità piena. */
const FULL_RAIN = 3;
const FULL_SNOW = 1.6;

/** Griglia meteo letta dagli shader: R nuvole, G pioggia, B neve. */
export function createWeatherTexture(): DataTexture {
  const texture = new DataTexture(new Uint8Array(GRID_COLUMNS * GRID_ROWS * 4), GRID_COLUMNS, GRID_ROWS, RGBAFormat);
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** `hour` può essere frazionaria: fra due ore i valori sfumano. */
export function writeWeather(texture: DataTexture, data: MeteoData, hour: number) {
  const pixels = texture.image.data as Uint8Array;
  const from = Math.min(Math.floor(hour), data.cloud.length - 1);
  const to = Math.min(from + 1, data.cloud.length - 1);
  const t = hour - from;
  const at = (series: number[][], cell: number) => (series[from]?.[cell] ?? 0) * (1 - t) + (series[to]?.[cell] ?? 0) * t;
  for (let cell = 0; cell < GRID_COLUMNS * GRID_ROWS; cell++) {
    pixels[cell * 4] = at(data.cloud, cell) * 255;
    pixels[cell * 4 + 1] = Math.min(1, Math.sqrt(at(data.rain, cell) / FULL_RAIN)) * 255;
    pixels[cell * 4 + 2] = Math.min(1, Math.sqrt(at(data.snow, cell) / FULL_SNOW)) * 255;
    pixels[cell * 4 + 3] = 255;
  }
  texture.needsUpdate = true;
}
