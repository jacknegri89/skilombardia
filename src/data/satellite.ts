import data from "./satellite.json";
import type { ResortModel } from "./types";

const models = data as unknown as Record<string, ResortModel>;

export function getModel(slug: string): ResortModel {
  const model = models[slug];
  if (!model) {
    throw new Error(`Modello 3D mancante: ${slug}`);
  }
  return model;
}
