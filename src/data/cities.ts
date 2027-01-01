import type { LatLon } from "./types";

/** Città di partenza proposte in "Dove scio?". */
export const CITIES: Record<string, LatLon> = {
  Milano: [45.464, 9.19], Bergamo: [45.695, 9.67], Brescia: [45.539, 10.22], Como: [45.809, 9.085], Cremona: [45.133, 10.023], Lecco: [45.856, 9.397],
  Lodi: [45.314, 9.503], Mantova: [45.156, 10.791], Monza: [45.584, 9.273], Pavia: [45.185, 9.158], Sondrio: [46.17, 9.87], Varese: [45.82, 8.825],
};
