import type { LatLon } from "@/data/types";

export function directions([lat, lon]: LatLon): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}
