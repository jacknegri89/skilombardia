/** Quote da AWS Terrain Tiles (formato Terrarium), con copia locale in .cache/terrain. */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const CACHE = ".cache/terrain";
const TILE = 256;
const EARTH = 40075016.686;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function toPixel(lat, lon, zoom) {
  const size = TILE * 2 ** zoom;
  const rad = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * size, ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * size];
}

export function toLatLon(x, y, zoom) {
  const size = TILE * 2 ** zoom;
  return [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI, (x / size) * 360 - 180];
}

export function metersPerPixel(lat, zoom) {
  return (EARTH * Math.cos((lat * Math.PI) / 180)) / (TILE * 2 ** zoom);
}

/** Riquadro di un modello in pixel mercatore: centro fra base e cima, lato `extent` in metri. Lo condividono foto, rilievo, boschi e paesi. */
export function modelFrame({ base, top }, extent, zoom) {
  const lat = (base[0] + top[0]) / 2;
  const [x, y] = toPixel(lat, (base[1] + top[1]) / 2, zoom);
  const half = extent / metersPerPixel(lat, zoom) / 2;
  return { west: x - half, north: y - half, side: half * 2 };
}

async function readTile(zoom, x, y) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, `${zoom}-${x}-${y}.png`);
  if (!existsSync(file)) {
    const response = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`);
    if (!response.ok) {
      throw new Error(`Tassello ${zoom}/${x}/${y}: HTTP ${response.status}`);
    }
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
  }
  const rgb = await sharp(file).removeAlpha().raw().toBuffer();
  return Float32Array.from({ length: TILE * TILE }, (_, i) => rgb[i * 3] * 256 + rgb[i * 3 + 1] + rgb[i * 3 + 2] / 256 - 32768);
}

/** Campionatore bilineare sul rettangolo indicato, in pixel mercatore. */
export async function createSampler(zoom, x0, y0, x1, y1) {
  const [firstX, firstY, lastX, lastY] = [x0, y0, x1, y1].map((value) => Math.floor(value / TILE));
  const columns = lastX - firstX + 1;
  const rows = lastY - firstY + 1;
  const tiles = await Promise.all(Array.from({ length: columns * rows }, (_, i) => readTile(zoom, firstX + (i % columns), firstY + Math.floor(i / columns))));
  const at = (px, py) => {
    const x = clamp(px - firstX * TILE, 0, columns * TILE - 1);
    const y = clamp(py - firstY * TILE, 0, rows * TILE - 1);
    return tiles[Math.floor(y / TILE) * columns + Math.floor(x / TILE)][(y % TILE) * TILE + (x % TILE)];
  };
  return (px, py) => {
    const x = Math.floor(px);
    const y = Math.floor(py);
    const fx = px - x;
    const fy = py - y;
    return (at(x, y) * (1 - fx) + at(x + 1, y) * fx) * (1 - fy) + (at(x, y + 1) * (1 - fx) + at(x + 1, y + 1) * fx) * fy;
  };
}
