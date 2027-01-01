/** Griglia di quote in metri, righe da nord a sud e colonne da ovest a est. */
export interface Heightfield {
  data: Uint16Array;
  width: number;
  height: number;
  /** Quota interpolata; u e v vanno da 0 a 1 (v verso sud). */
  sample: (u: number, v: number) => number;
}

const cache = new Map<string, Promise<Heightfield>>();

/** Carica un file .bin prodotto da scripts/build-terrain.mjs. */
export function loadHeightfield(file: string, width: number, height: number): Promise<Heightfield> {
  const cached = cache.get(file);
  if (cached) {
    return cached;
  }
  const request = fetchHeightfield(file, width, height);
  cache.set(file, request);
  // Un errore di rete non deve restare in cache.
  request.catch(() => cache.delete(file));
  return request;
}

async function fetchHeightfield(file: string, width: number, height: number): Promise<Heightfield> {
  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(`Rilievo non disponibile: ${file} (HTTP ${response.status})`);
  }
  const data = new Uint16Array(await response.arrayBuffer());
  if (data.length !== width * height) {
    throw new Error(`Rilievo incompleto: ${file}`);
  }
  return { data, width, height, sample: createSampler(data, width, height) };
}

export function createSampler(data: Uint16Array, width: number, height: number) {
  const at = (x: number, y: number) => data[y * width + x] ?? 0;
  return (u: number, v: number): number => {
    const x = Math.min(Math.max(u, 0), 1) * (width - 1);
    const y = Math.min(Math.max(v, 0), 1) * (height - 1);
    const x0 = Math.min(Math.floor(x), width - 2);
    const y0 = Math.min(Math.floor(y), height - 2);
    const fx = x - x0;
    const fy = y - y0;
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
}
