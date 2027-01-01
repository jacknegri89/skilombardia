/** Ancore presenti in ogni impaginato; l'ordine nella pagina può cambiare. */
export const SECTIONS = {
  benvenuti: "Benvenuti",
  modello: "Modello 3D",
  neve: "Neve e meteo",
  skipass: "Skipass",
  storie: "Storie",
} as const;

export type SectionId = keyof typeof SECTIONS;
