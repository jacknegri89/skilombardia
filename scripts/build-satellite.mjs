/**
 * Fotografie satellitari per la mappa e per i modelli 3D dei comprensori.
 *
 *   node scripts/build-satellite.mjs --map                (foto di base della mappa regionale)
 *   node scripts/build-satellite.mjs --detail 1/3         (un terzo dei riquadri ravvicinati)
 *   node scripts/build-satellite.mjs --detail-index       (elenco dei riquadri in src/data/map-detail.json)
 *   node scripts/build-satellite.mjs --resorts            (tutti)
 *   node scripts/build-satellite.mjs --resorts bormio,livigno
 *   node scripts/build-satellite.mjs --photos             (solo le foto più recenti di quelle già pubblicate)
 *   node scripts/build-satellite.mjs --index              (riunisce i dati in src/data/satellite.json)
 *
 * Fonte: Copernicus Sentinel-2 L2A. Per ogni comprensorio sceglie l'ultimo passaggio senza nuvole ("adesso")
 * e uno di inizio stagione ("prima"). Rilanciarlo aggiorna le immagini.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";
import sharp from "sharp";
import { resorts } from "../src/data/resorts.ts";
import { createSampler, metersPerPixel, toLatLon, toPixel } from "./lib/elevation.mjs";
import { seasonOn } from "./lib/price-reader.mjs";
import { readWindow, searchScenes, toUtm32 } from "./lib/sentinel.mjs";

const OUT = "public/sat";
const META = ".cache/satellite";
const INDEX = "src/data/satellite.json";
const REGION_DATE = "2026-12-06";
/** Il passaggio del 6 dicembre non copre l'angolo di Mantova: lì si usa quello del giorno prima. */
const REGION_FILL_DATE = "2026-12-05";
const REGION_WIDTH = 4096;
const MAP_OUT = "public/mappa";
const MAP_INDEX = "src/data/map-detail.json";
const MAP_ZOOM = 11;
/** La regione è divisa in 16 x 16 riquadri; esistono solo quelli di montagna dentro il confine. */
const DETAIL_TILES = 16;
const DETAIL_PHOTO = 1024;
const DETAIL_GRID = 257;
const DETAIL_MIN_RELIEF = 250;
const DETAIL_MIN_LAND = 0.04;
/** Stessa esagerazione verticale della mappa: VERTICAL_SCALE e WORLD_WIDTH in src/experience/map/region.ts. */
const MAP_VERTICAL = 0.0011;
const MAP_WORLD = 100;
/** Margine per non bruciare la neve al sole: lo shader lo recupera con PHOTO_GAIN. */
const PHOTO_GAIN = 1.25;
const PHOTO = 1280;
const MODEL_SIZE = 288;
const MODEL_ZOOM = 12;
const BANDS = ["red", "green", "blue"];
/** Classi SCL: nuvole medie, alte e cirri. Le ombre sono escluse, in montagna sono quasi sempre dei versanti. */
const CLOUD = new Set([8, 9, 10]);
const MAX_CLOUD = 0.05;
/** "Adesso" è l'ultimo passaggio limpido di queste settimane; "prima" uno di inizio stagione. */
const RECENT_DAYS = 24;
const TODAY = new Date().toISOString().slice(0, 10);
const RECENT_FROM = new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString().slice(0, 10);
const SEASON_YEAR = seasonOn(TODAY).slice(0, 4);
const EARLY = { from: `${SEASON_YEAR}-11-24`, to: `${SEASON_YEAR}-12-06` };
const PHOTO_QUALITY = { adesso: 84, prima: 78 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Curva filmica: tiene insieme versanti in ombra e neve al sole. */
function tone(reflectance) {
  const value = Math.max(0, reflectance) * 1.05;
  return 255 * Math.min(1, (value * (1 + value * 0.35)) / (0.18 + value)) ** 0.8;
}
const TONE = Uint8Array.from({ length: 20001 }, (_, i) => Math.round(tone(i / 10000)));

function sampleBilinear({ data, width, height, bands }, x, y, band) {
  const x0 = clamp(Math.floor(x), 0, width - 2);
  const y0 = clamp(Math.floor(y), 0, height - 2);
  const fx = clamp(x - x0, 0, 1);
  const fy = clamp(y - y0, 0, 1);
  const at = (px, py) => data[(py * width + px) * bands + band];
  const [a, b, c, d] = [at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)];
  if (!a || !b || !c || !d) {
    return 0;
  }
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

/** Coordinate UTM di ogni pixel di uscita: calcolate su una griglia rada e interpolate. */
function projectGrid(width, height, zoom, x0, y0, x1, y1) {
  const step = 32;
  const columns = Math.ceil(width / step) + 1;
  const rows = Math.ceil(height / step) + 1;
  const nodes = new Float64Array(columns * rows * 2);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const [lat, lon] = toLatLon(x0 + ((col * step + 0.5) / width) * (x1 - x0), y0 + ((row * step + 0.5) / height) * (y1 - y0), zoom);
      nodes.set(toUtm32(lat, lon), (row * columns + col) * 2);
    }
  }
  return (px, py) => {
    const gx = px / step;
    const gy = py / step;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    const fx = gx - cx;
    const fy = gy - cy;
    const i = (cy * columns + cx) * 2;
    const j = i + columns * 2;
    return [0, 1].map((k) => (nodes[i + k] * (1 - fx) + nodes[i + 2 + k] * fx) * (1 - fy) + (nodes[j + k] * (1 - fx) + nodes[j + 2 + k] * fx) * fy);
  };
}

function boundsOf(project, width, height) {
  const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1], [width / 2, 0], [width / 2, height - 1]].map(([x, y]) => project(x, y));
  const east = corners.map(([x]) => x);
  const north = corners.map(([, y]) => y);
  return [Math.min(...east) - 100, Math.min(...north) - 100, Math.max(...east) + 100, Math.max(...north) + 100];
}

/** Compone le scene di una data in un'immagine RGB. Restituisce anche la quota di pixel vuoti. */
async function compose(scenes, project, width, height, resolution) {
  const box = boundsOf(project, width, height);
  const rgb = Buffer.alloc(width * height * 3);
  const filled = new Uint8Array(width * height);
  for (const scene of scenes) {
    if (!filled.includes(0)) {
      break;
    }
    const layers = await Promise.all(BANDS.map((band) => readWindow(scene.assets[band], box, resolution)));
    if (layers.some((layer) => !layer)) {
      continue;
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (filled[i]) {
          continue;
        }
        const [east, north] = project(x, y);
        const values = layers.map((layer) => {
          const px = (east - layer.west) / layer.pixel - 0.5;
          const py = (layer.north - north) / layer.pixel - 0.5;
          if (px < 0 || py < 0 || px > layer.width - 1 || py > layer.height - 1) {
            return 0;
          }
          return sampleBilinear(layer, px, py, 0);
        });
        if (values.every((value) => value > 0)) {
          filled[i] = 1;
          values.forEach((value, c) => {
            rgb[i * 3 + c] = TONE[Math.min(20000, Math.round(value))];
          });
        }
      }
    }
  }
  return { rgb, empty: 1 - filled.reduce((sum, value) => sum + value, 0) / filled.length };
}

/** Frazione di nuvole e di vuoto nel riquadro per una data. */
async function inspect(scenes, project, size) {
  const box = boundsOf(project, size, size);
  const layers = (await Promise.all(scenes.map((scene) => readWindow(scene.assets.scl, box, 20)))).filter(Boolean);
  const probes = 90;
  let cloudy = 0;
  let empty = 0;
  for (let row = 0; row < probes; row++) {
    for (let col = 0; col < probes; col++) {
      const [east, north] = project(((col + 0.5) / probes) * (size - 1), ((row + 0.5) / probes) * (size - 1));
      let value = 0;
      for (const layer of layers) {
        const px = Math.floor((east - layer.west) / layer.pixel);
        const py = Math.floor((layer.north - north) / layer.pixel);
        if (!value && px >= 0 && py >= 0 && px < layer.width && py < layer.height) {
          value = layer.data[py * layer.width + px];
        }
      }
      cloudy += Number(CLOUD.has(value));
      empty += Number(value === 0);
    }
  }
  return { cloud: cloudy / probes ** 2, empty: empty / probes ** 2 };
}

function groupByDate(scenes) {
  const groups = new Map();
  for (const scene of scenes) {
    groups.set(scene.date, [...(groups.get(scene.date) ?? []), scene]);
  }
  return [...groups].map(([date, list]) => ({ date, scenes: list.sort((a, b) => a.empty - b.empty) }));
}

/** Prima data limpida nell'ordine dato; se nessuna lo è, la meno nuvolosa. */
async function pickClear(groups, project) {
  let best = null;
  for (const group of groups) {
    const { cloud, empty } = await inspect(group.scenes, project, PHOTO);
    if (empty > 0.01) {
      continue;
    }
    if (cloud <= MAX_CLOUD) {
      return { ...group, cloud };
    }
    if (!best || cloud < best.cloud) {
      best = { ...group, cloud };
    }
  }
  return best;
}

/** Il riquadro del modello 3D: le foto devono combaciare con il rilievo. */
function frameOf(resort, patch) {
  const lat = (resort.base[0] + resort.top[0]) / 2;
  const lon = (resort.base[1] + resort.top[1]) / 2;
  const extent = clamp(patch.extent * 1.6, 9000, 16000);
  const [cx, cy] = toPixel(lat, lon, MODEL_ZOOM);
  const half = extent / metersPerPixel(lat, MODEL_ZOOM) / 2;
  const frame = [cx - half, cy - half, cx + half, cy + half];
  return { extent, half, frame, project: projectGrid(PHOTO, PHOTO, MODEL_ZOOM, ...frame), bbox: [lon - 0.01, lat - 0.01, lon + 0.01, lat + 0.01] };
}

async function findRecent({ bbox, project }) {
  const scenes = await searchScenes({ bbox, from: RECENT_FROM, to: TODAY });
  return pickClear(groupByDate(scenes).sort((a, b) => b.date.localeCompare(a.date)), project);
}

async function findEarly({ bbox, project }) {
  const scenes = await searchScenes({ bbox, ...EARLY });
  return pickClear(groupByDate(scenes).sort((a, b) => a.date.localeCompare(b.date)), project);
}

async function savePhoto(slug, name, { scenes, date }, project) {
  const src = `/sat/${slug}-${name}.webp`;
  const { rgb } = await compose(scenes, project, PHOTO, PHOTO, 10);
  await sharp(rgb, { raw: { width: PHOTO, height: PHOTO, channels: 3 } }).sharpen({ sigma: 0.8, m1: 0.6, m2: 1.4 }).webp({ quality: PHOTO_QUALITY[name] }).toFile(path.join("public", src));
  return { src, date };
}

/** Sostituisce solo le foto superate e solo con una limpida: una nuvola sulle piste è peggio di una foto vecchia. */
async function refreshPhotos(resort, patch, model) {
  const place = frameOf(resort, patch);
  const next = { ...model };
  const recent = await findRecent(place);
  if (recent && recent.cloud <= MAX_CLOUD && recent.date > model.now.date) {
    next.now = await savePhoto(resort.slug, "adesso", recent, place.project);
  }
  if (model.before.date < EARLY.from && TODAY > EARLY.to) {
    const early = await findEarly(place);
    if (early && early.cloud <= MAX_CLOUD) {
      next.before = await savePhoto(resort.slug, "prima", early, place.project);
    }
  }
  console.log(`${resort.slug}: adesso ${model.now.date} → ${next.now.date}, prima ${model.before.date} → ${next.before.date}`);
  return next;
}

async function buildResort(resort, patch) {
  const place = frameOf(resort, patch);
  const { extent, half, frame, project } = place;

  const sample = await createSampler(MODEL_ZOOM, ...frame);
  const grid = new Uint16Array(MODEL_SIZE ** 2);
  for (let i = 0; i < grid.length; i++) {
    const u = (i % MODEL_SIZE) / (MODEL_SIZE - 1);
    const v = Math.floor(i / MODEL_SIZE) / (MODEL_SIZE - 1);
    grid[i] = clamp(Math.round(sample(frame[0] + u * half * 2, frame[1] + v * half * 2) * 10), 0, 65535);
  }
  await writeFile(path.join(OUT, `${resort.slug}.bin`), Buffer.from(grid.buffer));

  const [now, before] = await Promise.all([findRecent(place), findEarly(place)]);
  if (!now || !before) {
    throw new Error("nessun passaggio utile");
  }
  const [nowPhoto, beforePhoto] = await Promise.all([savePhoto(resort.slug, "adesso", now, project), savePhoto(resort.slug, "prima", before, project)]);
  let low = Infinity;
  let high = 0;
  for (const value of grid) {
    low = Math.min(low, value / 10);
    high = Math.max(high, value / 10);
  }
  const scale = patch.extent / extent;
  const meta = {
    file: `/sat/${resort.slug}.bin`,
    size: MODEL_SIZE,
    extent: Math.round(extent),
    min: Math.round(low),
    max: Math.round(high),
    now: nowPhoto,
    before: beforePhoto,
    path: patch.path.map(([x, y, z]) => [Number(((x - 0.5) * scale + 0.5).toFixed(5)), Number(((y - 0.5) * scale + 0.5).toFixed(5)), z]),
  };
  await writeFile(path.join(META, `${resort.slug}.json`), JSON.stringify(meta));
  console.log(`${resort.slug}: adesso ${now.date} (nuvole ${(now.cloud * 100).toFixed(1)}%), prima ${before.date} (${(before.cloud * 100).toFixed(1)}%)`);
}

const smoothstep = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  if (c <= 0.04045) {
    return c / 12.92;
  }
  return ((c + 0.055) / 1.055) ** 2.4;
});
const ENCODED = Uint8Array.from({ length: 4097 }, (_, i) => {
  const c = i / 4096;
  if (c <= 0.0031308) {
    return Math.round(c * 12.92 * 255);
  }
  return Math.round((1.055 * c ** (1 / 2.4) - 0.055) * 255);
});
const SUN = [0.42, 0.62, 0.66].map((value) => value / Math.hypot(0.42, 0.62, 0.66));

/** Luce del rilievo stampata nella foto: la mappa non deve più calcolarla a ogni pixel. */
function relight(rgb, width, height, elevationAt, pixelWorld) {
  const rows = Array.from({ length: height + 2 }, (_, y) => Float32Array.from({ length: width + 2 }, (__, x) => elevationAt(x - 0.5, y - 0.5)));
  const slope = MAP_VERTICAL / (2 * pixelWorld);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (rows[y + 1][x] - rows[y + 1][x + 2]) * slope;
      const dz = (rows[y][x + 1] - rows[y + 2][x + 1]) * slope;
      const sun = (dx * SUN[0] + SUN[1] + dz * SUN[2]) / Math.hypot(dx, 1, dz);
      const light = 0.74 + 0.5 * smoothstep(-0.1, 0.95, sun);
      const shadow = 1 - smoothstep(0.05, 0.5, sun);
      const i = (y * width + x) * 3;
      [0.94, 1.02, 1.12].forEach((tint, c) => {
        const lit = LINEAR[rgb[i + c]] * light;
        const value = (lit * (1 + (tint - 1) * shadow) + 0.012 * shadow) / PHOTO_GAIN;
        rgb[i + c] = ENCODED[Math.round(clamp(value, 0, 1) * 4096)];
      });
    }
  }
}

async function openMap() {
  const { bounds } = JSON.parse(await readFile("src/data/region-terrain.json", "utf8"));
  const [x0, y0] = toPixel(bounds.north, bounds.west, MAP_ZOOM);
  const [x1, y1] = toPixel(bounds.south, bounds.east, MAP_ZOOM);
  const sample = await createSampler(MAP_ZOOM, x0, y0, x1, y1);
  const found = await searchScenes({ bbox: [bounds.west, bounds.south, bounds.east, bounds.north], from: REGION_FILL_DATE, to: REGION_DATE });
  const scenes = found.sort((a, b) => b.date.localeCompare(a.date) || a.empty - b.empty);
  return { x0, y0, x1, y1, sample, scenes, aspect: (y1 - y0) / (x1 - x0) };
}

async function buildMap() {
  const { x0, y0, x1, y1, sample, scenes, aspect } = await openMap();
  const height = Math.round(REGION_WIDTH * aspect);
  const project = projectGrid(REGION_WIDTH, height, MAP_ZOOM, x0, y0, x1, y1);
  const { rgb, empty } = await compose(scenes, project, REGION_WIDTH, height, 40);
  const step = (x1 - x0) / REGION_WIDTH;
  const sharpened = await sharp(rgb, { raw: { width: REGION_WIDTH, height, channels: 3 } }).sharpen({ sigma: 0.8 }).raw().toBuffer();
  relight(sharpened, REGION_WIDTH, height, (x, y) => sample(x0 + x * step, y0 + y * step), MAP_WORLD / REGION_WIDTH);
  const image = () => sharp(sharpened, { raw: { width: REGION_WIDTH, height, channels: 3 } });
  await image().webp({ quality: 72 }).toFile(path.join(MAP_OUT, "base.webp"));
  await image().resize(3072).webp({ quality: 70 }).toFile(path.join(MAP_OUT, "base-telefono.webp"));
  console.log(`mappa ${REGION_WIDTH}x${height}, vuoto ${(empty * 100).toFixed(1)}%`);
}

/** Differenze fra quote vicine, byte alti e bassi separati: compresse pesano circa la metà. */
function packHeights(grid, side) {
  const packed = Buffer.alloc(grid.length * 2);
  for (let i = 0; i < grid.length; i++) {
    let before = 0;
    if (i % side > 0) {
      before = grid[i - 1];
    } else if (i > 0) {
      before = grid[i - side];
    }
    const delta = (grid[i] - before) & 0xffff;
    packed[i] = delta & 0xff;
    packed[grid.length + i] = delta >> 8;
  }
  return deflateSync(packed, { level: 9 });
}

async function buildDetail(part, parts) {
  const map = await openMap();
  const mask = await sharp("public/terrain/region-mask.png").raw().toBuffer({ resolveWithObject: true });
  const tileX = (map.x1 - map.x0) / DETAIL_TILES;
  const tileY = (map.y1 - map.y0) / DETAIL_TILES;
  const landIn = (col, row) => {
    const { width, height, channels } = mask.info;
    const cellX = width / DETAIL_TILES;
    const cellY = height / DETAIL_TILES;
    let inside = 0;
    let total = 0;
    for (let y = Math.floor(row * cellY); y < (row + 1) * cellY && y < height; y += 4) {
      for (let x = Math.floor(col * cellX); x < (col + 1) * cellX && x < width; x += 4) {
        inside += Number(mask.data[(y * width + x) * channels] > 127);
        total += 1;
      }
    }
    return inside / total;
  };
  const jobs = [];
  for (let id = 0; id < DETAIL_TILES ** 2; id++) {
    const col = id % DETAIL_TILES;
    const row = Math.floor(id / DETAIL_TILES);
    const left = map.x0 + col * tileX;
    const top = map.y0 + row * tileY;
    const grid = new Uint16Array(DETAIL_GRID ** 2);
    for (let i = 0; i < grid.length; i++) {
      const u = (i % DETAIL_GRID) / (DETAIL_GRID - 1);
      const v = Math.floor(i / DETAIL_GRID) / (DETAIL_GRID - 1);
      grid[i] = clamp(Math.round(map.sample(left + u * tileX, top + v * tileY)), 0, 65535);
    }
    const relief = grid.reduce((a, b) => Math.max(a, b)) - grid.reduce((a, b) => Math.min(a, b));
    if (relief >= DETAIL_MIN_RELIEF && landIn(col, row) >= DETAIL_MIN_LAND) {
      jobs.push({ col, row, left, top, grid });
    }
  }
  const mine = jobs.filter((_, i) => i % parts === part);
  console.log(`riquadri: ${jobs.length}, in questa parte ${mine.length}`);
  const next = async () => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const { col, row, left, top, grid } = job;
      const name = path.join(MAP_OUT, `${col}-${row}`);
      if (existsSync(`${name}.webp`)) {
        continue;
      }
      const project = projectGrid(DETAIL_PHOTO, DETAIL_PHOTO, MAP_ZOOM, left, top, left + tileX, top + tileY);
      const { rgb, empty } = await compose(map.scenes, project, DETAIL_PHOTO, DETAIL_PHOTO, 10);
      const sharpened = await sharp(rgb, { raw: { width: DETAIL_PHOTO, height: DETAIL_PHOTO, channels: 3 } }).sharpen({ sigma: 0.8, m1: 0.6, m2: 1.4 }).raw().toBuffer();
      const at = (x, y) => map.sample(left + (x / DETAIL_PHOTO) * tileX, top + (y / DETAIL_PHOTO) * tileY);
      relight(sharpened, DETAIL_PHOTO, DETAIL_PHOTO, at, MAP_WORLD / DETAIL_TILES / DETAIL_PHOTO);
      await writeFile(`${name}.bin`, packHeights(grid, DETAIL_GRID));
      await sharp(sharpened, { raw: { width: DETAIL_PHOTO, height: DETAIL_PHOTO, channels: 3 } }).webp({ quality: 74 }).toFile(`${name}.webp`);
      console.log(`${col}-${row} vuoto ${(empty * 100).toFixed(1)}%`);
    }
  };
  await Promise.all([next(), next(), next()]);
}

async function indexDetail() {
  const names = (await readdir(MAP_OUT)).filter((name) => /^\d+-\d+\.webp$/.test(name)).map((name) => name.slice(0, -5));
  names.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  await writeFile(MAP_INDEX, JSON.stringify({ tiles: DETAIL_TILES, grid: DETAIL_GRID, names }));
  console.log(`Riquadri ravvicinati: ${names.length}`);
}

await mkdir(OUT, { recursive: true });
await mkdir(META, { recursive: true });
await mkdir(MAP_OUT, { recursive: true });
const args = process.argv.slice(2);
if (args.includes("--map")) {
  await buildMap();
}
if (args.includes("--detail")) {
  const [part, parts] = args[args.indexOf("--detail") + 1].split("/").map(Number);
  await buildDetail(part - 1, parts);
}
if (args.includes("--detail-index")) {
  await indexDetail();
}
if (args.includes("--resorts")) {
  const list = args[args.indexOf("--resorts") + 1];
  const patches = JSON.parse(await readFile("src/data/resort-terrain.json", "utf8"));
  const chosen = resorts.filter((resort) => !list || list.split(",").includes(resort.slug));
  for (const resort of chosen) {
    try {
      await buildResort(resort, patches[resort.slug]);
    } catch (error) {
      console.error(`${resort.slug}: ERRORE ${error.message}`);
      process.exitCode = 1;
    }
  }
}
if (args.includes("--photos")) {
  const patches = JSON.parse(await readFile("src/data/resort-terrain.json", "utf8"));
  const index = JSON.parse(await readFile(INDEX, "utf8"));
  const only = args[args.indexOf("--photos") + 1];
  for (const resort of resorts.filter(({ slug }) => !only || only.split(",").includes(slug))) {
    try {
      index[resort.slug] = await refreshPhotos(resort, patches[resort.slug], index[resort.slug]);
    } catch (error) {
      // Resta la foto di prima: si riprova al giro successivo.
      console.error(`${resort.slug}: non aggiornato, ${error.message}`);
    }
  }
  await writeFile(INDEX, JSON.stringify(index));
}
if (args.includes("--index")) {
  const index = {};
  for (const { slug } of resorts) {
    index[slug] = JSON.parse(await readFile(path.join(META, `${slug}.json`), "utf8"));
  }
  await writeFile(INDEX, JSON.stringify(index));
  console.log(`Indice: ${Object.keys(index).length} comprensori`);
}
