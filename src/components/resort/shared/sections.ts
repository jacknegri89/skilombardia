/** Ancore presenti in ogni impaginato; l'ordine nella pagina può cambiare. */
export const SECTIONS = {
  benvenuti: "Benvenuti",
  modello: "Modello 3D",
  neve: "Neve e meteo",
  skipass: "Skipass",
  storie: "Storie",
} as const;

/** Sul telefono: così le voci stanno tutte nella barra. */
export const SHORT_SECTIONS: Record<keyof typeof SECTIONS, string> = {
  benvenuti: "Inizio",
  modello: "3D",
  neve: "Neve",
  skipass: "Skipass",
  storie: "Storie",
};

export type SectionId = keyof typeof SECTIONS;
