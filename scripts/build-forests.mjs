/**
 * Maschera dei boschi attorno a ogni comprensorio: dice ai modelli 3D dove piantare gli alberi.
 *
 *   node scripts/build-forests.mjs
 *   node scripts/build-forests.mjs livigno,bormio
 *
 * Fonte: ESA WorldCover 2021, 10 metri per pixel, CC BY 4.0. Ogni maschera combacia con la foto e il rilievo in public/sat.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { resorts } from "../src/data/resorts.ts";
import { metersPerPixel, toLatLon, toPixel } from "./lib/elevation.mjs";
import { readWindow } from "./lib/sentinel.mjs";

const SOURCE = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map";
/** Classe 10: copertura arborea. */
const TREES = 10;
/** I file coprono 3 gradi e prendono il nome dall'angolo a sud-ovest. */
const FILE_DEGREES = 3;
const RESOLUTION = 1 / 12_000;
const ZOOM = 12;
const SIZE = 640;
/** Letture per lato di ogni pixel: la maschera contiene la quota di bosco, non un sì o no. */
const PROBES = 2;
const WORKERS = 4;

const cornerOf = (degrees) => Math.floor(degrees / FILE_DEGREES) * FILE_DEGREES;
const fileAt = (lat, lon) => `${SOURCE}/ESA_WorldCover_10m_2021_v200_N${String(cornerOf(lat)).padStart(2, "0")}E${String(cornerOf(lon)).padStart(3, "0")}_Map.tif`;

/** Lo stesso riquadro di foto e rilievo: centro fra base e cima, lato `extent` in metri. */
function frameOf({ base, top }, extent) {
  const lat = (base[0] + top[0]) / 2;
  const [x, y] = toPixel(lat, (base[1] + top[1]) / 2, ZOOM);
  const half = extent / metersPerPixel(lat, ZOOM) / 2;
  return { west: x - half, north: y - half, side: half * 2 };
}

async function loadCover({ west, north, side }) {
  const [topLat, leftLon] = toLatLon(west, north, ZOOM);
  const [bottomLat, rightLon] = toLatLon(west + side, north + side, ZOOM);
  const corners = [[topLat, leftLon], [topLat, rightLon], [bottomLat, leftLon], [bottomLat, rightLon]];
  const urls = [...new Set(corners.map(([lat, lon]) => fileAt(lat, lon)))];
  const layers = (await Promise.all(urls.map((url) => readWindow(url, [leftLon, bottomLat, rightLon, topLat], RESOLUTION)))).filter(Boolean);
  return (lat, lon) => {
    for (const layer of layers) {
      const x = Math.floor((lon - layer.west) / layer.pixel);
      const y = Math.floor((layer.north - lat) / layer.pixel);
      if (x >= 0 && y >= 0 && x < layer.width && y < layer.height) return layer.data[y * layer.width + x];
    }
    throw new Error(`Punto senza dati: ${lat.toFixed(4)}, ${lon.toFixed(4)}`);
  };
}

async function build(resort, { extent }) {
  const frame = frameOf(resort, extent);
  const coverAt = await loadCover(frame);
  const mask = Buffer.alloc(SIZE * SIZE);
  const fine = SIZE * PROBES;
  let wooded = 0;
  for (let i = 0; i < fine * fine; i += 1) {
    const x = i % fine;
    const y = Math.floor(i / fine);
    const [lat, lon] = toLatLon(frame.west + ((x + 0.5) / fine) * frame.side, frame.north + ((y + 0.5) / fine) * frame.side, ZOOM);
    if (coverAt(lat, lon) === TREES) {
      mask[Math.floor(y / PROBES) * SIZE + Math.floor(x / PROBES)] += Math.floor(255 / PROBES ** 2);
      wooded += 1;
    }
  }
  const { size } = await sharp(mask, { raw: { width: SIZE, height: SIZE, channels: 1 } }).webp({ quality: 60 }).toFile(path.join("public", "sat", `${resort.slug}-bosco.webp`));
  console.log(`${resort.slug}: bosco ${Math.round((wooded / fine ** 2) * 100)}%, ${Math.round(size / 1024)} KB`);
}

const models = JSON.parse(await readFile("src/data/satellite.json", "utf8"));
const wanted = process.argv[2]?.split(",");
const queue = resorts.filter(({ slug }) => !wanted || wanted.includes(slug));
if (!queue.length) throw new Error(`Comprensorio sconosciuto: ${process.argv[2]}`);
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let resort = queue.shift(); resort; resort = queue.shift()) await build(resort, models[resort.slug]);
}));
