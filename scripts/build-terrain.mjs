/**
 * Genera il rilievo della Lombardia e dei singoli comprensori.
 *
 * Fonti: AWS Terrain Tiles (formato Terrarium) e confini provinciali openpolis/ISTAT.
 * I tasselli restano in .cache/, quindi rieseguire lo script non riscarica nulla.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { resorts } from "../src/data/resorts.ts";

const CACHE = ".cache/terrain";
const OUT = "public/terrain";
const TILE = 256;
const REGION_ZOOM = 9;
const PATCH_ZOOM = 11;
const PATCH_SIZE = 192;
const PATH_POINTS = 72;
const EARTH = 40075016.686;
const BOUNDS = { west: 8.44, east: 11.48, south: 44.64, north: 46.69 };
const GRID_WIDTH = 1024;
const MASK_WIDTH = 2048;
const WORLD_WIDTH = 100;
const BORDERS_URL = "https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_provinces.geojson";
const LOMBARDY_CODE = 3;

/** Il lago è l'area alla quota dello specchio d'acqua raggiungibile dal punto indicato. */
const LAKES = [
  { name: "Garda", level: 65, seed: [45.6, 10.67], km2: 370 },
  { name: "Como", level: 189, tolerance: 12, seed: [46.05, 9.27], km2: 146 },
  { name: "Maggiore", level: 193, seed: [45.95, 8.63], km2: 213 },
  { name: "Iseo", level: 186, seed: [45.75, 10.07], km2: 65 },
  { name: "Lugano", level: 262, tolerance: 20, seed: [45.985, 8.98], km2: 49 },
  { name: "Idro", level: 368, seed: [45.78, 10.515], km2: 11 },
  { name: "Varese", level: 238, tolerance: 7, seed: [45.815, 8.735], km2: 15 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function toPixel(lat, lon, zoom) {
  const size = TILE * 2 ** zoom;
  const rad = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * size, ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * size];
}

function metersPerPixel(lat, zoom) {
  return (EARTH * Math.cos((lat * Math.PI) / 180)) / (TILE * 2 ** zoom);
}

const tiles = new Map();
async function loadTile(zoom, x, y) {
  const key = `${zoom}-${x}-${y}`;
  if (!tiles.has(key)) {
    tiles.set(key, readTile(key, `${zoom}/${x}/${y}`));
  }
  return tiles.get(key);
}

async function readTile(key, route) {
  const file = path.join(CACHE, `${key}.png`);
  if (!existsSync(file)) {
    const response = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${route}.png`);
    if (!response.ok) {
      throw new Error(`Tassello ${route}: HTTP ${response.status}`);
    }
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
  }
  const rgb = await sharp(file).removeAlpha().raw().toBuffer();
  const elevation = new Float32Array(TILE * TILE);
  for (let i = 0; i < elevation.length; i++) {
    elevation[i] = rgb[i * 3] * 256 + rgb[i * 3 + 1] + rgb[i * 3 + 2] / 256 - 32768;
  }
  return elevation;
}

/** Carica tutti i tasselli di un rettangolo in pixel e restituisce un campionatore bilineare. */
async function createSampler(zoom, x0, y0, x1, y1) {
  const first = [Math.floor(x0 / TILE), Math.floor(y0 / TILE)];
  const last = [Math.floor(x1 / TILE), Math.floor(y1 / TILE)];
  const columns = last[0] - first[0] + 1;
  const jobs = [];
  for (let y = first[1]; y <= last[1]; y++) {
    for (let x = first[0]; x <= last[0]; x++) {
      jobs.push(loadTile(zoom, x, y));
    }
  }
  const loaded = await Promise.all(jobs);
  const width = columns * TILE;
  const height = (last[1] - first[1] + 1) * TILE;
  const at = (px, py) => {
    const x = clamp(px - first[0] * TILE, 0, width - 1);
    const y = clamp(py - first[1] * TILE, 0, height - 1);
    const tile = loaded[Math.floor(y / TILE) * columns + Math.floor(x / TILE)];
    return tile[(y % TILE) * TILE + (x % TILE)];
  };
  return (px, py) => {
    const x = Math.floor(px);
    const y = Math.floor(py);
    const fx = px - x;
    const fy = py - y;
    const top = at(x, y) * (1 - fx) + at(x + 1, y) * fx;
    const bottom = at(x, y + 1) * (1 - fx) + at(x + 1, y + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
}

async function loadBorders() {
  const file = path.join(CACHE, "lombardia.json");
  if (!existsSync(file)) {
    const response = await fetch(BORDERS_URL);
    if (!response.ok) {
      throw new Error(`Confini: HTTP ${response.status}`);
    }
    const all = await response.json();
    const features = all.features.filter((feature) => feature.properties.reg_istat_code_num === LOMBARDY_CODE);
    if (features.length !== 12) {
      throw new Error(`Attese 12 province lombarde, trovate ${features.length}`);
    }
    await writeFile(file, JSON.stringify({ type: "FeatureCollection", features }));
  }
  return JSON.parse(await readFile(file, "utf8")).features;
}

function ringsOf(feature) {
  if (feature.geometry.type === "Polygon") {
    return feature.geometry.coordinates;
  }
  return feature.geometry.coordinates.flat();
}

const LAKE_TOLERANCE = 9;

/** Il rilievo sull'acqua è rumoroso: si parte dal pixel più vicino alla quota nota. */
function nearestAtLevel(elevation, width, x, y, level) {
  let best = { index: -1, distance: Infinity };
  for (let dy = -25; dy <= 25; dy++) {
    for (let dx = -25; dx <= 25; dx++) {
      const index = (y + dy) * width + x + dx;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(elevation[index] - level) < 3 && distance < best.distance) {
        best = { index, distance };
      }
    }
  }
  return best.index;
}

function floodLake(elevation, width, height, start, level, tolerance = LAKE_TOLERANCE) {
  const mask = new Uint8Array(width * height);
  const stack = [start];
  mask[start] = 1;
  while (stack.length > 0) {
    const index = stack.pop();
    const x = index % width;
    for (const [next, inside] of [[index - 1, x > 0], [index + 1, x < width - 1], [index - width, true], [index + width, true]]) {
      if (inside && next >= 0 && next < mask.length && !mask[next] && Math.abs(elevation[next] - level) < tolerance) {
        mask[next] = 1;
        stack.push(next);
      }
    }
  }
  return mask;
}

/** Semplificazione di Douglas-Peucker, iterativa. */
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const dx = points[b][0] - ax;
    const dy = points[b][1] - ay;
    const length = Math.hypot(dx, dy) || 1;
    let worst = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const px = points[i][0] - ax;
      const py = points[i][1] - ay;
      let distance = Math.abs(px * dy - py * dx) / length;
      if (length === 1) {
        distance = Math.hypot(px, py);
      }
      if (distance > worst) {
        worst = distance;
        index = i;
      }
    }
    if (worst > tolerance) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Unisce le province e ricava il contorno esterno: i segmenti condivisi si annullano. */
function regionOutline(features) {
  const edges = new Map();
  const key = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  for (const ring of features.flatMap(ringsOf)) {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = key(ring[i]);
      const b = key(ring[i + 1]);
      if (edges.has(`${b}|${a}`)) {
        edges.delete(`${b}|${a}`);
      } else {
        edges.set(`${a}|${b}`, [ring[i], ring[i + 1], a, b]);
      }
    }
  }
  const next = new Map([...edges.values()].map((edge) => [edge[2], edge]));
  let longest = [];
  while (next.size > 0) {
    let [cursor] = next.keys();
    const loop = [];
    while (next.has(cursor)) {
      const edge = next.get(cursor);
      next.delete(cursor);
      loop.push(edge[0]);
      cursor = edge[3];
    }
    if (loop.length > longest.length) {
      longest = loop;
    }
  }
  return longest;
}

async function buildRegion() {
  const [x0, y0] = toPixel(BOUNDS.north, BOUNDS.west, REGION_ZOOM);
  const [x1, y1] = toPixel(BOUNDS.south, BOUNDS.east, REGION_ZOOM);
  const aspect = (y1 - y0) / (x1 - x0);
  const sample = await createSampler(REGION_ZOOM, x0, y0, x1, y1);
  const project = (lat, lon) => {
    const [px, py] = toPixel(lat, lon, REGION_ZOOM);
    return [(px - x0) / (x1 - x0), (py - y0) / (y1 - y0)];
  };

  const gridHeight = Math.round(GRID_WIDTH * aspect);
  const grid = new Uint16Array(GRID_WIDTH * gridHeight);
  let maxElevation = 0;
  for (let row = 0; row < gridHeight; row++) {
    for (let col = 0; col < GRID_WIDTH; col++) {
      const height = sample(x0 + (col / (GRID_WIDTH - 1)) * (x1 - x0), y0 + (row / (gridHeight - 1)) * (y1 - y0));
      grid[row * GRID_WIDTH + col] = clamp(Math.round(height), 0, 65535);
      maxElevation = Math.max(maxElevation, height);
    }
  }
  await writeFile(path.join(OUT, "region.bin"), Buffer.from(grid.buffer));

  const maskHeight = Math.round(MASK_WIDTH * aspect);
  const rawWidth = Math.round(x1 - x0);
  const rawHeight = Math.round(y1 - y0);
  const raw = new Float32Array(rawWidth * rawHeight);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = sample(Math.round(x0) + (i % rawWidth), Math.round(y0) + Math.floor(i / rawWidth));
  }
  const water = Buffer.alloc(rawWidth * rawHeight);
  for (const lake of LAKES) {
    const [u, v] = project(...lake.seed);
    const start = nearestAtLevel(raw, rawWidth, Math.round(u * rawWidth), Math.round(v * rawHeight), lake.level);
    const mask = floodLake(raw, rawWidth, rawHeight, start, lake.level, lake.tolerance);
    let count = 0;
    mask.forEach((value, i) => {
      if (value) {
        water[i] = 255;
        count++;
      }
    });
    const area = (count * metersPerPixel(lake.seed[0], REGION_ZOOM) ** 2) / 1e6;
    console.log(`  lago ${lake.name}: ${area.toFixed(0)} km² (atteso ${lake.km2})`);
  }

  const features = await loadBorders();
  const toSvg = (ring) => `M${ring.map(([lon, lat]) => project(lat, lon).map((n, i) => (n * [MASK_WIDTH, maskHeight][i]).toFixed(1)).join(",")).join("L")}Z`;
  const outline = regionOutline(features);
  const provinces = features.flatMap(ringsOf).map(toSvg).join("");
  const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${MASK_WIDTH}" height="${maskHeight}"><rect width="100%" height="100%" fill="#000"/>${body}</svg>`);
  const channel = (input) => sharp(input).resize(MASK_WIDTH, maskHeight, { fit: "fill", kernel: "cubic" }).toColourspace("b-w").raw().toBuffer();
  const [land, borders, lakes] = await Promise.all([
    channel(svg(`<path d="${toSvg(outline)}" fill="#fff"/>`)),
    channel(svg(`<path d="${provinces}" fill="none" stroke="#fff" stroke-width="2.4"/>`)),
    sharp(water, { raw: { width: rawWidth, height: rawHeight, channels: 1 } }).resize(MASK_WIDTH, maskHeight, { fit: "fill", kernel: "cubic" }).blur(1.6).toColourspace("b-w").raw().toBuffer(),
  ]);
  const rgb = Buffer.alloc(MASK_WIDTH * maskHeight * 3);
  for (let i = 0; i < MASK_WIDTH * maskHeight; i++) {
    rgb[i * 3] = land[i];
    rgb[i * 3 + 1] = borders[i];
    rgb[i * 3 + 2] = lakes[i];
  }
  await sharp(rgb, { raw: { width: MASK_WIDTH, height: maskHeight, channels: 3 } }).png({ compressionLevel: 9 }).toFile(path.join(OUT, "region-mask.png"));

  const depth = WORLD_WIDTH * aspect;
  const world = outline.map(([lon, lat]) => {
    const [u, v] = project(lat, lon);
    return [(u - 0.5) * WORLD_WIDTH, (v - 0.5) * depth];
  });
  const meta = {
    grid: [GRID_WIDTH, gridHeight],
    world: [WORLD_WIDTH, Number(depth.toFixed(4))],
    bounds: BOUNDS,
    maxElevation: Math.round(maxElevation),
    /** Contorno della regione, [x, z] in unità mondo. */
    outline: simplify(world, 0.03).map((p) => p.map((n) => Number(n.toFixed(3)))),
  };
  await writeFile("src/data/region-terrain.json", JSON.stringify(meta));
  console.log(`  griglia ${meta.grid.join("x")}, contorno ${meta.outline.length} punti, quota max ${meta.maxElevation} m`);
}

/** Cella vicina al punto indicato con la quota più prossima a quella ufficiale. */
function snap(grid, extent, uv, elevation) {
  const cell = extent / (PATCH_SIZE - 1);
  let best = { index: 0, score: Infinity };
  for (let i = 0; i < grid.length; i++) {
    const dx = (i % PATCH_SIZE) * cell - uv[0] * extent;
    const dy = Math.floor(i / PATCH_SIZE) * cell - uv[1] * extent;
    const distance = Math.hypot(dx, dy);
    if (distance < 2200) {
      const score = distance / 900 + Math.abs(grid[i] - elevation) / 45;
      if (score < best.score) {
        best = { index: i, score };
      }
    }
  }
  return best.index;
}

/** Dijkstra dalla cima alla base: risalire costa molto, quindi la linea segue valloni e dorsali. */
function descend(grid, extent, start, goal) {
  const cell = extent / (PATCH_SIZE - 1);
  const cost = new Float64Array(grid.length).fill(Infinity);
  const from = new Int32Array(grid.length).fill(-1);
  const heap = [[0, start]];
  cost[start] = 0;
  const push = (entry) => {
    heap.push(entry);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= heap[i][0]) {
        break;
      }
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const root = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let small = i;
        for (const child of [2 * i + 1, 2 * i + 2]) {
          if (child < heap.length && heap[child][0] < heap[small][0]) {
            small = child;
          }
        }
        if (small === i) {
          break;
        }
        [heap[small], heap[i]] = [heap[i], heap[small]];
        i = small;
      }
    }
    return root;
  };
  while (heap.length > 0) {
    const [current, index] = pop();
    if (index === goal) {
      break;
    }
    if (current > cost[index]) {
      continue;
    }
    const x = index % PATCH_SIZE;
    const y = Math.floor(index / PATCH_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= PATCH_SIZE || ny >= PATCH_SIZE) {
          continue;
        }
        const next = ny * PATCH_SIZE + nx;
        const length = cell * Math.hypot(dx, dy);
        const rise = grid[next] - grid[index];
        const slope = Math.abs(rise) / length;
        const total = current + length * (1 + 5 * Math.max(0, slope - 0.3)) + Math.max(0, rise) * 14;
        if (total < cost[next]) {
          cost[next] = total;
          from[next] = index;
          push([total, next]);
        }
      }
    }
  }
  const cells = [];
  for (let i = goal; i !== -1; i = from[i]) {
    cells.unshift([i % PATCH_SIZE, Math.floor(i / PATCH_SIZE)]);
  }
  return cells;
}

function smoothPath(cells) {
  let points = cells;
  for (let pass = 0; pass < 6; pass++) {
    points = points.map((point, i) => {
      const a = points[i - 1];
      const b = points[i + 1];
      if (!a || !b) {
        return point;
      }
      return [(a[0] + point[0] * 2 + b[0]) / 4, (a[1] + point[1] * 2 + b[1]) / 4];
    });
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = lengths.at(-1);
  return Array.from({ length: PATH_POINTS }, (_, k) => {
    const target = (k / (PATH_POINTS - 1)) * total;
    const i = clamp(lengths.findIndex((length) => length >= target), 1, points.length - 1);
    const t = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return [0, 1].map((axis) => points[i - 1][axis] + (points[i][axis] - points[i - 1][axis]) * t);
  });
}

async function buildPatch(resort) {
  const lat = (resort.base[0] + resort.top[0]) / 2;
  const lon = (resort.base[1] + resort.top[1]) / 2;
  const scale = metersPerPixel(lat, PATCH_ZOOM);
  const [cx, cy] = toPixel(lat, lon, PATCH_ZOOM);
  const span = [resort.base, resort.top].map((p) => toPixel(...p, PATCH_ZOOM));
  const reach = Math.max(Math.abs(span[0][0] - span[1][0]), Math.abs(span[0][1] - span[1][1])) * scale;
  const extent = Math.max(5200, reach * 1.45 + 1200);
  const half = extent / scale / 2;
  const sample = await createSampler(PATCH_ZOOM, cx - half, cy - half, cx + half, cy + half);

  const grid = new Uint16Array(PATCH_SIZE * PATCH_SIZE);
  for (let i = 0; i < grid.length; i++) {
    const u = (i % PATCH_SIZE) / (PATCH_SIZE - 1);
    const v = Math.floor(i / PATCH_SIZE) / (PATCH_SIZE - 1);
    grid[i] = clamp(Math.round(sample(cx + (u - 0.5) * 2 * half, cy + (v - 0.5) * 2 * half)), 0, 65535);
  }
  const uvOf = (point) => {
    const [px, py] = toPixel(...point, PATCH_ZOOM);
    return [(px - cx) / (2 * half) + 0.5, (py - cy) / (2 * half) + 0.5];
  };
  const top = snap(grid, extent, uvOf(resort.top), resort.max);
  const base = snap(grid, extent, uvOf(resort.base), resort.min);
  const cells = smoothPath(descend(grid, extent, top, base));
  const heightAt = (x, y) => {
    const ix = clamp(Math.floor(x), 0, PATCH_SIZE - 2);
    const iy = clamp(Math.floor(y), 0, PATCH_SIZE - 2);
    const fx = x - ix;
    const fy = y - iy;
    const i = iy * PATCH_SIZE + ix;
    return (grid[i] * (1 - fx) + grid[i + 1] * fx) * (1 - fy) + (grid[i + PATCH_SIZE] * (1 - fx) + grid[i + PATCH_SIZE + 1] * fx) * fy;
  };
  await writeFile(path.join(OUT, `${resort.slug}.bin`), Buffer.from(grid.buffer));
  const errors = [Math.round(grid[top] - resort.max), Math.round(grid[base] - resort.min)];
  return {
    errors,
    terrain: {
      file: `/terrain/${resort.slug}.bin`,
      size: PATCH_SIZE,
      extent: Math.round(extent),
      minElevation: grid.reduce((a, b) => Math.min(a, b)),
      maxElevation: grid.reduce((a, b) => Math.max(a, b)),
      path: cells.map(([x, y]) => [
        Number((x / (PATCH_SIZE - 1)).toFixed(4)),
        Number((y / (PATCH_SIZE - 1)).toFixed(4)),
        Math.round(heightAt(x, y)),
      ]),
    },
  };
}

await mkdir(CACHE, { recursive: true });
await mkdir(OUT, { recursive: true });
console.log("Regione");
await buildRegion();
console.log("Comprensori (scarto in metri tra rilievo e quote ufficiali: cima, base)");
const output = {};
const results = await Promise.all(resorts.map(async (resort) => [resort.slug, await buildPatch(resort)]));
for (const [slug, { terrain, errors }] of results) {
  output[slug] = terrain;
  let flag = "";
  if (errors.some((error) => Math.abs(error) > 60)) {
    flag = "  <-- da controllare";
  }
  console.log(`  ${slug.padEnd(24)} ${String(errors[0]).padStart(5)} ${String(errors[1]).padStart(5)}  ${terrain.extent} m${flag}`);
}
await writeFile("src/data/resort-terrain.json", JSON.stringify(output));
console.log(`Tasselli usati: ${tiles.size}`);
