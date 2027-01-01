/**
 * Tempi di guida dalle città ai comprensori, senza traffico e senza i valichi chiusi d'inverno.
 * Una sola richiesta al server dimostrativo di OSRM (dati OpenStreetMap); il risultato resta nel progetto.
 */
import { writeFile } from "node:fs/promises";
import { CITIES } from "../src/data/cities.ts";
import { resorts } from "../src/data/resorts.ts";

const OUTPUT = new URL("../src/data/drive-times.json", import.meta.url);
/** Oltre questa distanza fra strada e punto cercato il tempo non vale: la base non è raggiungibile in auto. */
const FAR_FROM_ROAD_M = 1500;

/** Qui le piste iniziano in quota: in auto si arriva al paese da cui parte la funivia. */
const VALLEY = {
  "piani-di-bobbio": { place: [45.944, 9.467], to: "Barzio" },
  "piani-di-artavaggio": { place: [45.932, 9.487], to: "Moggio" },
  "pian-delle-betulle": { place: [46.031, 9.381], to: "Margno" },
};

/** Valichi chiusi con la neve: OSRM li considera sempre aperti. */
const CLOSED_PASSES = {
  "San Marco": [46.0472, 9.6233],
  Vivione: [46.0364, 10.1992],
  Crocedomini: [45.9092, 10.4131],
  Gavia: [46.3436, 10.4878],
  Stelvio: [46.5286, 10.4533],
  Mortirolo: [46.2483, 10.2983],
  "Forcola di Livigno": [46.4411, 10.0561],
  "Culmine San Pietro": [45.9106, 9.5325],
};
/** Paesi sulle strade che d'inverno restano aperte: servono a trovare il giro alternativo. */
const TOWNS = { Bormio: [46.467, 10.37], Tirano: [46.216, 10.168], Aprica: [46.153, 10.151], Edolo: [46.179, 10.333], Bagolino: [45.824, 10.466] };
/** Se passare dal valico non allunga il viaggio, il percorso proposto passava già di lì. */
const SAME_ROUTE_S = 60;

const cities = Object.entries(CITIES);
const passes = Object.entries(CLOSED_PASSES);
const towns = Object.values(TOWNS);
const hubs = cities.length + towns.length;
const starts = [...cities.map(([, place]) => place), ...towns, ...passes.map(([, place]) => place)];
const places = [...starts, ...resorts.map(({ slug, base }) => VALLEY[slug]?.place ?? base)];
const coordinates = places.map(([lat, lon]) => `${lon},${lat}`).join(";");
const sources = starts.map((_, i) => i).join(";");

const response = await fetch(
  `https://router.project-osrm.org/table/v1/driving/${coordinates}?sources=${sources}&annotations=duration,distance`,
  { signal: AbortSignal.timeout(40_000), headers: { "user-agent": "drive-times-build-script" } },
);
if (!response.ok) {
  throw new Error(`OSRM: HTTP ${response.status}`);
}
const table = await response.json();
if (table.code !== "Ok") {
  throw new Error(`OSRM: ${table.code}`);
}
passes.forEach(([name], i) => {
  const { name: road, distance } = table.destinations[hubs + i];
  console.log(`Valico ${name}: agganciato a ${road || "strada senza nome"}, ${Math.round(distance)} m`);
});

function crossesClosedPass(from, to) {
  return passes.some((_, i) => {
    const pass = hubs + i;
    return table.durations[from][pass] + table.durations[pass][to] <= table.durations[from][to] + SAME_ROUTE_S;
  });
}

function openLeg(from, to) {
  if (crossesClosedPass(from, to)) {
    return { seconds: Infinity, metres: Infinity };
  }
  return { seconds: table.durations[from][to], metres: table.distances[from][to] };
}

const roads = Array.from({ length: hubs }, (_, from) => Array.from({ length: hubs }, (_, to) => openLeg(from, to)));
for (let via = 0; via < hubs; via++) {
  for (let from = 0; from < hubs; from++) {
    for (let to = 0; to < hubs; to++) {
      const seconds = roads[from][via].seconds + roads[via][to].seconds;
      if (seconds < roads[from][to].seconds) {
        roads[from][to] = { seconds, metres: roads[from][via].metres + roads[via][to].metres };
      }
    }
  }
}

/** Il percorso diretto se è aperto, altrimenti il più breve sulle strade che restano aperte. */
function winterRoute(from, to) {
  const direct = openLeg(from, to);
  if (Number.isFinite(direct.seconds)) {
    return { ...direct, detour: false };
  }
  const options = roads[from].map((road, via) => {
    const leg = openLeg(via, to);
    return { seconds: road.seconds + leg.seconds, metres: road.metres + leg.metres, detour: true };
  });
  const best = options.toSorted((x, y) => x.seconds - y.seconds)[0];
  if (!Number.isFinite(best.seconds)) {
    return null;
  }
  return best;
}

const times = {};
resorts.forEach(({ slug }, index) => {
  const to = starts.length + index;
  const { distance } = table.destinations[to];
  if (distance > FAR_FROM_ROAD_M) {
    console.warn(`${slug}: strada più vicina a ${Math.round(distance)} m, escluso`);
    return;
  }
  const from = {};
  cities.forEach(([city], row) => {
    const route = winterRoute(row, to);
    if (!route) {
      console.warn(`${city} → ${slug}: solo da un valico chiuso, escluso`);
      return;
    }
    if (route.detour) {
      console.log(`${city} → ${slug}: ${Math.round(table.durations[row][to] / 60)} min dal valico, ${Math.round(route.seconds / 60)} d'inverno`);
    }
    from[city] = { minutes: Math.round(route.seconds / 60), km: Math.round(route.metres / 1000) };
  });
  times[slug] = { to: VALLEY[slug]?.to ?? null, from };
});
await writeFile(OUTPUT, `${JSON.stringify(times)}\n`);
console.log(`Tempi salvati per ${Object.keys(times).length} comprensori su ${resorts.length}`);
