/**
 * Piste da discesa e impianti di OpenStreetMap attorno ai comprensori, semplificati per la mappa 3D.
 * Una sola richiesta a Overpass. Il risultato resta sotto licenza ODbL.
 */
import { readFile, writeFile } from "node:fs/promises";
import { distanceKm, resorts } from "../src/data/resorts.ts";

const OUTPUT = new URL("../public/mappa/piste.json", import.meta.url);
const LIFTS = "^(cable_car|gondola|mixed_lift|chair_lift|drag_lift|t-bar|j-bar|platter|rope_tow|magic_carpet)$";
/** Il versante trentino di Ponte di Legno-Tonale, fuori dal confine lombardo. */
const TONALE = "46.20,10.50,46.32,10.68";
const QUERY = `[out:json][timeout:90];
area["ISO3166-2"="IT-25"][admin_level=4]->.l;
(way["piste:type"="downhill"](area.l);way["piste:type"="downhill"](${TONALE});)->.p;
(way["aerialway"~"${LIFTS}"](area.l);way["aerialway"~"${LIFTS}"](${TONALE});)->.i;
(relation["type"="route"]["piste:type"="downhill"](area.l);relation["type"="route"]["piste:type"="downhill"](${TONALE});)->.r;
.r out body;
(.p;.i;way(r.r););
out tags geom;`;

/** Ordine dei tipi in src/experience/map/slopes.ts. */
const KINDS = { novice: 0, easy: 0, intermediate: 1, advanced: 2, expert: 2 };
const UNKNOWN = 3;
const LIFT = 4;
const REACH_KM = 9;
const SLOPE_NEAR_KM = 1.2;
const TOLERANCE_M = 6;
/** Da un mese all'altro OpenStreetMap perde pochi tracciati: se ne mancano molti è la risposta a essere monca. */
const MIN_SHARE = 0.9;
/** Un decimillesimo di grado diviso dieci: circa un metro. */
const UNITS = 1e5;

const response = await fetch("https://overpass-api.de/api/interpreter", {
  method: "POST",
  body: new URLSearchParams({ data: QUERY }),
  headers: { "user-agent": "SkiLombardia-build-script" },
  signal: AbortSignal.timeout(100_000),
});
if (!response.ok) {
  throw new Error(`Overpass: HTTP ${response.status}`);
}
const { elements, osm3s, remark } = await response.json();
if (remark) {
  throw new Error(`Overpass: ${remark}`);
}

const routeTags = new Map();
for (const { type, tags, members } of elements) {
  if (type === "relation") {
    for (const { ref } of members.filter((member) => member.type === "way")) {
      routeTags.set(ref, tags);
    }
  }
}

const OUT_OF_USE = ["disused", "abandoned", "piste:abandoned"];
function isUsable({ tags = {}, geometry }) {
  const closed = geometry[0].lat === geometry.at(-1).lat && geometry[0].lon === geometry.at(-1).lon;
  const off = OUT_OF_USE.some((key) => tags[key] === "yes") || tags.access === "no" || tags.access === "private";
  // Le aree colorerebbero il contorno di una pista già disegnata.
  return !off && !closed && tags.area !== "yes" && tags["piste:difficulty"] !== "freeride";
}

function kindOf({ id, tags = {} }) {
  if (tags.aerialway) {
    return LIFT;
  }
  return KINDS[tags["piste:difficulty"] ?? routeTags.get(id)?.["piste:difficulty"]] ?? UNKNOWN;
}

const centres = resorts.map(({ base, top }) => [(base[0] + top[0]) / 2, (base[1] + top[1]) / 2]);
const isNear = ({ geometry }) => centres.some((centre) => distanceKm(centre, [geometry[0].lat, geometry[0].lon]) < REACH_KM);

function offsetM(point, a, b) {
  const scale = Math.cos((a.lat * Math.PI) / 180);
  const flat = ({ lat, lon }) => [(lon - a.lon) * 111_320 * scale, (lat - a.lat) * 111_320];
  const [px, py] = flat(point);
  const [bx, by] = flat(b);
  const length = bx * bx + by * by || 1;
  const along = Math.min(1, Math.max(0, (px * bx + py * by) / length));
  return Math.hypot(px - bx * along, py - by * along);
}

/** Douglas-Peucker. */
function simplify(points) {
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const offset = offsetM(points[i], points[0], points.at(-1));
    if (offset > far) {
      far = offset;
      index = i;
    }
  }
  if (far <= TOLERANCE_M) {
    return [points[0], points.at(-1)];
  }
  return [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
}

/** Tipo, primo punto e poi differenze: [tipo, lat, lon, dLat, dLon, …]. */
function pack(way) {
  const points = simplify(way.geometry).map(({ lat, lon }) => [Math.round(lat * UNITS), Math.round(lon * UNITS)]);
  return [kindOf(way), ...points.flatMap(([lat, lon], i) => {
    const [beforeLat, beforeLon] = points[i - 1] ?? [0, 0];
    return [lat - beforeLat, lon - beforeLon];
  })];
}

const ways = elements.filter(({ type, geometry }) => type === "way" && geometry?.length > 1);
const usable = ways.filter(isUsable).filter(isNear);
const slopePoints = usable.filter((way) => kindOf(way) !== LIFT).flatMap(({ geometry }) => geometry);
/** Le funivie che portano solo a un paese non servono a chi scia. */
function servesSlopes(way) {
  if (kindOf(way) !== LIFT) {
    return true;
  }
  const ends = [way.geometry[0], way.geometry.at(-1)];
  return ends.some((end) => slopePoints.some(({ lat, lon }) => distanceKm([end.lat, end.lon], [lat, lon]) < SLOPE_NEAR_KM));
}
const lines = usable.filter(servesSlopes).map(pack);
for (const [i, { slug }] of resorts.entries()) {
  const around = lines.filter((line) => distanceKm(centres[i], [line[1] / UNITS, line[2] / UNITS]) < 4);
  const lifts = around.filter(([kind]) => kind === LIFT).length;
  if (lifts === 0 || lifts === around.length) {
    console.warn(`${slug}: ${around.length - lifts} piste, ${lifts} impianti`);
  }
}
const published = JSON.parse(await readFile(OUTPUT, "utf8")).lines.length;
if (lines.length < published * MIN_SHARE) {
  throw new Error(`Solo ${lines.length} tracciati su ${published}: la risposta non è completa, il file resta com'era`);
}
await writeFile(OUTPUT, JSON.stringify({ source: "© OpenStreetMap contributors, ODbL 1.0", updated: osm3s.timestamp_osm_base.slice(0, 10), units: UNITS, lines }));
const tally = [0, 0, 0, 0, 0];
for (const [kind] of lines) {
  tally[kind] += 1;
}
console.log(`${lines.length} tracciati, ${lines.reduce((sum, line) => sum + (line.length - 1) / 2, 0)} punti; facili, medie, difficili, senza grado, impianti:`, tally.join(", "));
