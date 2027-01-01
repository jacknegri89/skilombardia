/**
 * Lettura parziale delle immagini Sentinel-2 L2A (COG pubblici su AWS, catalogo Earth Search).
 * Si scaricano solo i riquadri necessari, mai le scene intere.
 */
import { fromUrl } from "geotiff";

const CATALOG = "https://earth-search.aws.element84.com/v1/search";
const RAD = Math.PI / 180;

/** WGS84 -> UTM zona 32N, serie di Krüger troncata: errore sotto il millimetro in Lombardia. */
export function toUtm32(lat, lon) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const n = f / (2 - f);
  const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64);
  const alpha = [n / 2 - (2 * n ** 2) / 3 + (5 * n ** 3) / 16, (13 * n ** 2) / 48 - (3 * n ** 3) / 5, (61 * n ** 3) / 240];
  const e = Math.sqrt(f * (2 - f));
  const phi = lat * RAD;
  const lambda = (lon - 9) * RAD;
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - e * Math.atanh(e * Math.sin(phi)));
  const xi = Math.atan2(t, Math.cos(lambda));
  const eta = Math.atanh(Math.sin(lambda) / Math.sqrt(1 + t * t));
  let north = xi;
  let east = eta;
  alpha.forEach((value, i) => {
    const k = 2 * (i + 1);
    north += value * Math.sin(k * xi) * Math.cosh(k * eta);
    east += value * Math.cos(k * xi) * Math.sinh(k * eta);
  });
  return [500000 + 0.9996 * A * east, 0.9996 * A * north];
}

export async function searchScenes({ bbox, from, to, cloud = 60 }) {
  const response = await fetch(CATALOG, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      collections: ["sentinel-2-l2a"],
      bbox,
      datetime: `${from}T00:00:00Z/${to}T23:59:59Z`,
      query: { "eo:cloud_cover": { lt: cloud } },
      limit: 300,
    }),
  });
  if (!response.ok) {
    throw new Error(`Catalogo Sentinel-2: HTTP ${response.status}`);
  }
  const { features } = await response.json();
  return features.map((feature) => ({
    id: feature.id,
    date: feature.properties.datetime.slice(0, 10),
    tile: feature.properties["grid:code"],
    cloud: feature.properties["eo:cloud_cover"],
    empty: feature.properties["s2:nodata_pixel_percentage"] ?? 0,
    assets: Object.fromEntries(Object.entries(feature.assets).map(([key, asset]) => [key, asset.href])),
  }));
}

const files = new Map();
function open(url) {
  if (!files.has(url)) {
    files.set(url, fromUrl(url));
  }
  return files.get(url);
}

/** Legge il riquadro UTM alla risoluzione disponibile più vicina, mai peggiore di quella chiesta. */
async function readOnce(url, [west, south, east, north], resolution) {
  const tiff = await open(url);
  const base = await tiff.getImage(0);
  const [originX, originY] = base.getOrigin();
  const size = Math.abs(base.getResolution()[0]);
  const count = await tiff.getImageCount();
  let image = base;
  let pixel = size;
  for (let i = 1; i < count; i++) {
    const candidate = await tiff.getImage(i);
    const step = (size * base.getWidth()) / candidate.getWidth();
    if (step <= resolution * 1.05 && step > pixel) {
      image = candidate;
      pixel = step;
    }
  }
  const x0 = Math.max(0, Math.floor((west - originX) / pixel) - 1);
  const y0 = Math.max(0, Math.floor((originY - north) / pixel) - 1);
  const x1 = Math.min(image.getWidth(), Math.ceil((east - originX) / pixel) + 1);
  const y1 = Math.min(image.getHeight(), Math.ceil((originY - south) / pixel) + 1);
  if (x1 <= x0 || y1 <= y0) {
    return null;
  }
  const data = await image.readRasters({ window: [x0, y0, x1, y1], interleave: true });
  return { data, width: x1 - x0, height: y1 - y0, bands: image.getSamplesPerPixel(), west: originX + x0 * pixel, north: originY - y0 * pixel, pixel };
}

/** La rete cade spesso su centinaia di letture parziali: ogni riquadro si riprova con attese crescenti. */
export async function readWindow(url, box, resolution) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await readOnce(url, box, resolution);
    } catch (error) {
      if (attempt === 5) {
        throw error;
      }
      files.delete(url);
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}
