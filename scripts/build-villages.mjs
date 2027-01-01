/**
 * Case e impianti di OpenStreetMap attorno a ogni comprensorio, per i modelli 3D.
 *
 *   node scripts/build-villages.mjs
 *   node scripts/build-villages.mjs livigno,bormio
 *   node scripts/build-villages.mjs --mancanti
 *
 * Ogni edificio diventa il rettangolo più piccolo che lo contiene. Il risultato resta sotto licenza ODbL.
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { resorts } from "../src/data/resorts.ts";
import { modelFrame, toLatLon, toPixel } from "./lib/elevation.mjs";
import { askOverpass } from "./lib/overpass.mjs";

const ZOOM = 12;
/** Passi in cui si divide il lato del riquadro: meno di 30 centimetri. */
const UNITS = 65_535;
/** Ordine dei tipi in src/experience/model/lifts.ts. */
const LIFTS = { cable_car: 0, gondola: 1, mixed_lift: 1, chair_lift: 2, drag_lift: 3, "t-bar": 3, "j-bar": 3, platter: 3, rope_tow: 3 };
const SKIPPED = new Set(["roof", "ruins", "construction", "no", "collapsed", "tent"]);
const MIN_AREA_M2 = 22;
/** I fondovalle arrivano alle città: oltre questo numero restano gli edifici più vicini a discesa e impianti. */
const MAX_HOUSES = 6000;
/** Se spariscono molti edifici in un colpo è la risposta a essere monca: il file resta com'era. */
const MIN_SHARE = 0.85;
/** È un servizio gratuito e condiviso: una richiesta alla volta, con una pausa fra l'una e l'altra. */
const PAUSE_MS = 4000;
/** Dopo tanti comprensori falliti di fila il servizio è fermo: insistere non serve. */
const GIVE_UP = 3;

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** Rettangolo di area minima attorno alla sagoma, in metri: centro, lunghezza, larghezza e angolo del lato lungo. */
function boundingBox(points) {
  let best = null;
  for (let i = 1; i < points.length; i += 1) {
    const angle = Math.atan2(points[i][1] - points[i - 1][1], points[i][0] - points[i - 1][0]);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const along = points.map(([x, y]) => x * cos + y * sin);
    const across = points.map(([x, y]) => y * cos - x * sin);
    const [left, right, top, bottom] = [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)];
    const area = (right - left) * (bottom - top);
    if (!best || area < best.area) {
      const [a, b] = [(left + right) / 2, (top + bottom) / 2];
      best = { area, x: a * cos - b * sin, y: a * sin + b * cos, length: right - left, width: bottom - top, angle };
    }
  }
  if (best.width > best.length) {
    return { ...best, length: best.width, width: best.length, angle: best.angle + Math.PI / 2 };
  }
  return best;
}

/** Dove OpenStreetMap non dice altezza o piani, una misura tipica per uso e superficie. */
function heightOf(tags, area) {
  const known = Number.parseFloat(tags.height);
  if (known > 2 && known < 60) return known;
  const levels = Number.parseFloat(tags["building:levels"]);
  if (levels > 0 && levels < 16) return levels * 3 + 2;
  if (tags.building === "church") return 14;
  if (["hotel", "apartments"].includes(tags.building)) return 13;
  if (["garage", "garages", "shed", "hut", "barn", "stable", "greenhouse"].includes(tags.building) || area < 60) return 4.5;
  if (area < 400) return 8.5;
  return 11;
}

const isUsed = ({ tags }) => !["disused", "abandoned"].some((key) => tags[key] === "yes") && !["no", "private"].includes(tags.access);

async function build(resort, { extent, path }) {
  const frame = modelFrame(resort, extent, ZOOM);
  const [north, west] = toLatLon(frame.west, frame.north, ZOOM);
  const [south, east] = toLatLon(frame.west + frame.side, frame.north + frame.side, ZOOM);
  const place = ({ lat, lon }) => {
    const [x, y] = toPixel(lat, lon, ZOOM);
    return [(x - frame.west) / frame.side, (y - frame.north) / frame.side];
  };
  const inside = ([u, v]) => u > 0.004 && u < 0.996 && v > 0.004 && v < 0.996;
  const { elements, updated } = await askOverpass(`[out:json][timeout:90][bbox:${[south, west, north, east].map((value) => value.toFixed(5)).join(",")}];
way[building];out tags geom qt;
way[aerialway~"^(${Object.keys(LIFTS).join("|")})$"]->.l;.l out body geom qt;
node(w.l)[aerialway=pylon];out ids qt;`);

  const pylons = new Set(elements.filter(({ type }) => type === "node").map(({ id }) => id));
  const lifts = elements.filter(({ type, tags, nodes }) => type === "way" && nodes && tags.aerialway in LIFTS).filter(isUsed).map(({ tags, nodes, geometry }) => {
    const points = geometry.map((point, i) => ({ at: place(point), pylon: Number(pylons.has(nodes[i])) }));
    const kept = points.filter(({ pylon }, i) => pylon || i === 0 || i === points.length - 1);
    return { kind: LIFTS[tags.aerialway], points: kept, known: kept.some(({ pylon }) => pylon) };
  }).filter(({ points }) => points.every(({ at }) => inside(at)));

  const anchors = [...path.map(([x, y]) => [x, y]), ...lifts.flatMap(({ points }) => points.map(({ at }) => at))];
  const houses = [];
  for (const { type, tags, nodes, geometry } of elements) {
    if (type !== "way" || nodes || !tags.building || SKIPPED.has(tags.building) || geometry.length < 4) continue;
    const box = boundingBox(geometry.map((point) => place(point).map((value) => value * extent)));
    const at = [box.x / extent, box.y / extent];
    if (box.area < MIN_AREA_M2 || !inside(at)) continue;
    const near = Math.min(...anchors.map(([u, v]) => Math.hypot(u - at[0], v - at[1])));
    houses.push({ near, packed: [
      ...at.map((value) => Math.round(value * UNITS)),
      Math.round(box.length * 10), Math.round(box.width * 10),
      ((Math.round((box.angle * 180) / Math.PI) % 180) + 180) % 180,
      Math.round(heightOf(tags, box.area) * 10),
    ] });
  }
  houses.sort((a, b) => a.near - b.near);

  const file = new URL(`../public/sat/${resort.slug}-paese.json`, import.meta.url);
  const before = await readFile(file, "utf8").then(JSON.parse, () => null);
  const kept = houses.slice(0, MAX_HOUSES).flatMap(({ packed }) => packed);
  if (before && (kept.length < before.houses.length * MIN_SHARE || lifts.length < before.lifts.length * MIN_SHARE)) {
    throw new Error(`risposta incompleta, ${kept.length / 6} edifici e ${lifts.length} impianti: il file resta com'era`);
  }
  const packedLifts = lifts.map(({ kind, points }) => [kind, ...points.flatMap(({ at, pylon }) => [...at.map((value) => Math.round(value * UNITS)), pylon])]);
  const body = JSON.stringify({ source: "© OpenStreetMap contributors, ODbL 1.0", updated, houses: kept, lifts: packedLifts });
  await writeFile(file, body);
  console.log(`${resort.slug}: ${houses.length} edifici (${kept.length / 6} tenuti), ${lifts.length} impianti di cui ${lifts.filter(({ known }) => known).length} con i piloni, ${Math.round(body.length / 1024)} KB`);
}

const models = JSON.parse(await readFile(new URL("../src/data/satellite.json", import.meta.url), "utf8"));
const [choice] = process.argv.slice(2);
function isWanted({ slug }) {
  if (choice === "--mancanti") return !existsSync(new URL(`../public/sat/${slug}-paese.json`, import.meta.url));
  return !choice || choice.split(",").includes(slug);
}
const queue = resorts.filter(isWanted);
if (!queue.length && choice !== "--mancanti") throw new Error(`Comprensorio sconosciuto: ${choice}`);
let failures = 0;
for (const resort of queue) {
  try {
    await build(resort, models[resort.slug]);
    failures = 0;
  } catch (error) {
    console.error(`${resort.slug}: ${error.message}`);
    process.exitCode = 1;
    failures += 1;
    if (failures === GIVE_UP) {
      console.error("Il servizio non risponde: i file restano com'erano, si riprova più tardi.");
      break;
    }
  }
  await pause(PAUSE_MS);
}
