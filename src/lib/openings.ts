/** Forma dei dati di /api/aperture, condivisa da server e pagine. */
export interface Count {
  open: number;
  total: number;
}

export interface Place {
  name: string;
  open: boolean;
}

export interface Opening {
  lifts: Count | null;
  slopes: Count | null;
  /** Elenco del gestore; vuoto quando pubblica solo i totali. */
  liftList: Place[];
  slopeList: Place[];
  /** Giorno dell'ultimo aggiornamento dichiarato dal gestore, ISO. */
  declared: string | null;
  /** Pagina del gestore da cui arrivano i dati. */
  source: string;
  /** Momento della lettura, ISO. */
  read: string;
}

/**
 * Perché un gestore non si legge bene: il sito non risponde, la pagina è cambiata,
 * oppure manca una delle due voci che di solito pubblica.
 */
export type OpeningProblem = "sito" | "pagina" | "voce";

export interface OpeningsData {
  updated: string;
  /** Null: il gestore pubblica le aperture, ma adesso la pagina non si legge. Assente: non le pubblica in forma leggibile. */
  resorts: Record<string, Opening | null>;
  /** Letture da sistemare, per slug: vedi /stato. */
  problems: Record<string, OpeningProblem>;
}

/** Quota di piste aperte, per ordinare; senza le piste vale quella degli impianti. */
export function openShare(opening: Opening | null | undefined): number {
  const count = opening?.slopes ?? opening?.lifts;
  if (!count) {
    return -1;
  }
  return count.open / count.total;
}

/** Vero se gira almeno un impianto o è aperta almeno una pista. */
export function isRunning({ lifts, slopes }: Opening): boolean {
  return (lifts?.open ?? 0) > 0 || (slopes?.open ?? 0) > 0;
}

const LIFT_WORDS = ["impianto", "impianti"] as const;
const SLOPE_WORDS = ["pista", "piste"] as const;

function part({ open, total }: Count, [one, many]: readonly [string, string]): string {
  let noun = many;
  if (total === 1) {
    noun = one;
  }
  // Spazi fissi: a capo si va solo fra impianti e piste.
  return `${open}\u00A0${noun}\u00A0su\u00A0${total}`;
}

/** "10 impianti su 11, 33 piste su 37" */
export function openText({ lifts, slopes }: Opening): string {
  const parts = [];
  if (lifts) {
    parts.push(part(lifts, LIFT_WORDS));
  }
  if (slopes) {
    parts.push(part(slopes, SLOPE_WORDS));
  }
  return parts.join(", ");
}

const clock = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

export function readTime(iso: string): string {
  return clock.format(new Date(iso));
}

export const PROBLEM_TEXT: Record<OpeningProblem, string> = {
  sito: "il sito del gestore non risponde",
  pagina: "la pagina è cambiata e non si legge più",
  voce: "si legge solo una parte: mancano gli impianti o le piste",
};

/** Stessi guasti, stessa chiave: chiuso un avviso, ne serve uno diverso per rivederlo. */
export function problemsKey(problems: Record<string, OpeningProblem>): string {
  return Object.entries(problems)
    .map(([slug, problem]) => `${slug}:${problem}`)
    .toSorted()
    .join("|");
}
