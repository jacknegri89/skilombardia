/**
 * Dati di OpenStreetMap da Private.coffee, che ammette l'uso in qualsiasi progetto.
 * Il server principale, overpass-api.de, sconsiglia invece siti e applicazioni:
 * https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances
 */
const SERVICE = "https://overpass.private.coffee/api/interpreter";
/** Nelle ore piene risponde 504 e chiede di aspettare: si riprova, lasciandogli respiro. */
const ATTEMPTS = 3;
const WAIT_MS = 20_000;

async function request(query) {
  const response = await fetch(SERVICE, {
    method: "POST",
    body: new URLSearchParams({ data: query }),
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
  return { elements, updated: osm3s.timestamp_osm_base.slice(0, 10) };
}

export async function askOverpass(query) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await request(query);
    } catch (error) {
      if (attempt === ATTEMPTS) {
        throw error;
      }
      await new Promise((done) => setTimeout(done, attempt * WAIT_MS));
    }
  }
}
