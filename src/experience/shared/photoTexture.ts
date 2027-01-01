import { SRGBColorSpace, Texture } from "three";

const cache = new Map<string, Promise<Texture>>();

/** Fotografia satellitare: decodifica fuori dal thread principale, prima riga a nord come le quote. */
export function loadPhoto(src: string, anisotropy = 8): Promise<Texture> {
  const cached = cache.get(src);
  if (cached) {
    return cached;
  }
  const request = fetchPhoto(src, anisotropy);
  cache.set(src, request);
  request.catch(() => cache.delete(src));
  return request;
}

export async function fetchPhoto(src: string, anisotropy: number): Promise<Texture> {
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error(`Immagine non disponibile: ${src} (HTTP ${response.status})`);
  }
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const texture = new Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}
