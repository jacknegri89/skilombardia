import type { Inks } from "@/experience/model/mountainMaterial";

export const LAYOUTS = ["vetta", "poster", "giornale", "topografia", "cartolina", "gara"] as const;
export type LayoutName = (typeof LAYOUTS)[number];

/** Colori di una pagina: carta e inchiostro per i testi, tinta per i fondi, accento per i segni. */
export interface Palette extends Inks {
  /** Testo leggibile sopra l'accento. */
  onAccent: string;
  /** Testo leggibile sopra la tinta. */
  onTint: string;
}

const DARK = "#10262f";
const SNOW = "#eef3f4";

const PALETTES = {
  notteBlu: { paper: SNOW, ink: "#0a1c27", tint: "#1f5a73", accent: "#f3b33d", onAccent: DARK, onTint: SNOW },
  ghiaccio: { paper: "#e6f3f8", ink: "#0b2a3d", tint: "#2b7ea3", accent: "#ff6a4d", onAccent: "#0b2a3d", onTint: "#ffffff" },
  alba: { paper: "#fbeee9", ink: "#2a1830", tint: "#8f3f63", accent: "#ffb45e", onAccent: "#2a1830", onTint: "#ffffff" },
  ghiacciaio: { paper: "#edf7f5", ink: "#07302f", tint: "#13706c", accent: "#c9f25b", onAccent: "#07302f", onTint: "#ffffff" },
  corallo: { paper: "#fdf3e7", ink: "#1c2b4a", tint: "#1f6f8b", accent: "#ff7a59", onAccent: "#1c2b4a", onTint: "#ffffff" },
  senape: { paper: "#fff6dc", ink: "#2b2140", tint: "#5b4a9c", accent: "#f2a71b", onAccent: "#2b2140", onTint: "#ffffff" },
  menta: { paper: "#f1faf3", ink: "#0f3a35", tint: "#c43d2c", accent: "#7cc9a5", onAccent: "#0f3a35", onTint: "#ffffff" },
  rosa: { paper: "#f8d9cd", ink: "#211a1c", tint: "#8d3b34", accent: "#d2432f", onAccent: "#ffffff", onTint: "#ffffff" },
  verdino: { paper: "#dce9da", ink: "#16261d", tint: "#2f6147", accent: "#1f5b3f", onAccent: "#ffffff", onTint: "#ffffff" },
  carta: { paper: "#f7f9f7", ink: "#17302d", tint: "#a9cdb2", accent: "#b1562a", onAccent: "#ffffff", onTint: "#17302d" },
  cianografia: { paper: "#174a80", ink: "#f1f7ff", tint: "#0d3563", accent: "#bfe0ff", onAccent: "#0d2c52", onTint: "#f1f7ff" },
  sentiero: { paper: "#fbf7ea", ink: "#33261c", tint: "#cfd9a4", accent: "#8a5a2b", onAccent: "#ffffff", onTint: "#33261c" },
  cielo: { paper: "#ffffff", ink: "#143a52", tint: "#8fc6e3", accent: "#e8412c", onAccent: "#ffffff", onTint: "#143a52" },
  pino: { paper: "#ffffff", ink: "#12352b", tint: "#9ccfb6", accent: "#c8452f", onAccent: "#ffffff", onTint: "#12352b" },
  pesca: { paper: "#ffffff", ink: "#3b2030", tint: "#f9c9a8", accent: "#2f6d8c", onAccent: "#ffffff", onTint: "#3b2030" },
  fanale: { paper: "#f5f6f7", ink: "#0b0c10", tint: "#2e3a52", accent: "#ff3b24", onAccent: "#0b0c10", onTint: "#ffffff" },
  neon: { paper: "#f2fbff", ink: "#07090f", tint: "#24356b", accent: "#d7ff3e", onAccent: "#07090f", onTint: "#ffffff" },
  ambra: { paper: "#fff8ec", ink: "#120d08", tint: "#4b3420", accent: "#ffa21f", onAccent: "#120d08", onTint: "#ffffff" },
} satisfies Record<string, Palette>;

/** Tappe vicine lungo la linea non condividono mai impaginato. */
const ASSIGNED: Record<string, readonly [LayoutName, keyof typeof PALETTES]> = {
  "piani-di-bobbio": ["poster", "corallo"],
  "foppolo-carona": ["giornale", "rosa"],
  madesimo: ["vetta", "ghiaccio"],
  valmalenco: ["topografia", "carta"],
  livigno: ["vetta", "notteBlu"],
  bormio: ["gara", "fanale"],
  "santa-caterina": ["poster", "senape"],
  "ponte-di-legno-tonale": ["vetta", "ghiacciaio"],
  aprica: ["giornale", "verdino"],
  colere: ["gara", "neon"],
  "monte-pora": ["cartolina", "cielo"],
  montecampione: ["topografia", "cianografia"],
  "cima-piazzi": ["poster", "menta"],
  "passo-stelvio": ["vetta", "alba"],
  lizzola: ["giornale", "rosa"],
  borno: ["gara", "ambra"],
  piazzatorre: ["cartolina", "pino"],
  teglio: ["topografia", "sentiero"],
  bagolino: ["giornale", "verdino"],
  maniva: ["poster", "corallo"],
  pescegallo: ["topografia", "carta"],
  "spiazzi-di-gromo": ["cartolina", "pesca"],
  "san-simone": ["giornale", "rosa"],
  "pian-del-poggio": ["poster", "senape"],
  "val-palot": ["cartolina", "cielo"],
  "pian-delle-betulle": ["topografia", "cianografia"],
  "monte-poieto": ["giornale", "verdino"],
  presolana: ["poster", "menta"],
  selvino: ["cartolina", "pesca"],
  "passo-forcora": ["topografia", "sentiero"],
  schilpario: ["poster", "corallo"],
  "lanzo-intelvi": ["cartolina", "pino"],
  "alpe-cainallo": ["giornale", "rosa"],
  "conca-dell-alben": ["topografia", "carta"],
  "piani-di-artavaggio": ["cartolina", "cielo"],
};

export function layoutOf(slug: string): { layout: LayoutName; palette: Palette } {
  const assigned = ASSIGNED[slug];
  if (!assigned) {
    throw new Error(`Impaginato non assegnato: ${slug}`);
  }
  return { layout: assigned[0], palette: PALETTES[assigned[1]] };
}
