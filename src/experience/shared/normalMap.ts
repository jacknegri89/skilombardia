import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from "three";
import type { Heightfield } from "./heightfield";

/** Normali a piena risoluzione dalle quote. `slope` converte uno scarto di quota nel rapporto con il passo della griglia. */
export function buildNormalMap({ data, width, height }: Heightfield, slope: number): DataTexture {
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const up = Math.max(y - 1, 0) * width;
    const down = Math.min(y + 1, height - 1) * width;
    for (let x = 0; x < width; x++) {
      const left = Math.max(x - 1, 0);
      const right = Math.min(x + 1, width - 1);
      const dx = (((data[y * width + left] ?? 0) - (data[y * width + right] ?? 0)) * slope) / 2;
      const dz = (((data[up + x] ?? 0) - (data[down + x] ?? 0)) * slope) / 2;
      const length = Math.hypot(dx, 1, dz);
      const index = (y * width + x) * 4;
      out[index] = (dx / length) * 127.5 + 127.5;
      out[index + 1] = 127.5 / length + 127.5;
      out[index + 2] = (dz / length) * 127.5 + 127.5;
      out[index + 3] = 255;
    }
  }
  const texture = new DataTexture(out, width, height, RGBAFormat);
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
