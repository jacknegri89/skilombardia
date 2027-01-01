/*
 * Avanzamenti dei glifi di Anybody 900 (in em) a larghezza 50, 100 e 150,
 * letti dalla tabella HVAR del font. Tra questi punti il font è lineare,
 * quindi la larghezza di un titolo si calcola sul server, senza misure nel DOM.
 */
const GLYPHS: Record<string, readonly [number, number, number]> = {
  A: [0.38, 0.787, 1.195], B: [0.372, 0.734, 1.097], C: [0.371, 0.727, 1.084], D: [0.371, 0.728, 1.085],
  E: [0.251, 0.607, 0.962], F: [0.25, 0.564, 0.877], G: [0.373, 0.753, 1.134], H: [0.372, 0.75, 1.128],
  I: [0.187, 0.35, 0.513], J: [0.369, 0.728, 1.087], K: [0.383, 0.704, 1.025], L: [0.254, 0.553, 0.853],
  M: [0.605, 1.006, 1.408], N: [0.481, 0.869, 1.258], O: [0.369, 0.749, 1.13], P: [0.373, 0.703, 1.033],
  Q: [0.369, 0.749, 1.13], R: [0.376, 0.725, 1.073], S: [0.375, 0.737, 1.1], T: [0.311, 0.69, 1.069],
  U: [0.373, 0.755, 1.137], V: [0.386, 0.751, 1.116], W: [0.609, 1.11, 1.61], X: [0.404, 0.753, 1.102],
  Y: [0.399, 0.771, 1.143], Z: [0.255, 0.626, 0.998],
  " ": [0.1, 0.263, 0.425], "'": [0.146, 0.212, 0.278], "’": [0.136, 0.231, 0.326],
  ".": [0.19, 0.281, 0.371], ",": [0.206, 0.35, 0.494], "-": [0.235, 0.495, 0.754],
};
const FALLBACK: readonly [number, number, number] = [0.4, 0.8, 1.2];
/** Spazio fra le lettere (em) per larghezza: stretto il carattere, più aria. Gli stessi valori sono in globals.css. */
const TRACKING: readonly (readonly [stretch: number, em: number])[] = [[50, 0.03], [62, 0.02], [88, 0.01], [105, -0.005], [125, -0.015], [150, -0.015]];
const MIN_STRETCH = 50;
const MAX_STRETCH = 150;

export function trackingFor(stretch: number): number {
  const next = TRACKING.findIndex(([limit]) => limit >= stretch);
  if (next < 0) {
    return TRACKING.at(-1)![1];
  }
  const [end, last] = TRACKING[next]!;
  const [start, first] = TRACKING[Math.max(next - 1, 0)]!;
  if (end === start) {
    return last;
  }
  return Math.round((first + ((last - first) * (stretch - start)) / (end - start)) * 10_000) / 10_000;
}

/** Larghezza in em di un testo in maiuscolo con la classe .display. */
export function measureEm(text: string, stretch: number): number {
  const position = Math.min(Math.max(stretch, MIN_STRETCH), MAX_STRETCH);
  const tracking = trackingFor(position);
  let width = 0;
  // La scomposizione toglie l'accento: "È" occupa quanto "E".
  for (const glyph of text.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")) {
    const [narrow, normal, wide] = GLYPHS[glyph] ?? FALLBACK;
    if (position < 100) {
      width += narrow + ((normal - narrow) * (position - 50)) / 50;
    } else {
      width += normal + ((wide - normal) * (position - 100)) / 50;
    }
    width += tracking;
  }
  return width;
}

/** Larghezza in em della parola più lunga: un titolo non può scendere sotto questa misura. */
export function widestWord(text: string, stretch = 125): number {
  return Math.max(...text.split(" ").map((word) => measureEm(word, stretch)));
}

/** Larghezza variabile che porta il testo alla misura richiesta, nei limiti del font. */
function stretchFor(text: string, targetEm: number): number {
  let low = MIN_STRETCH;
  let high = MAX_STRETCH;
  for (let step = 0; step < 12; step += 1) {
    const middle = (low + high) / 2;
    if (measureEm(text, middle) > targetEm) {
      high = middle;
    } else {
      low = middle;
    }
  }
  return Math.round(low * 10) / 10;
}

/** Al massimo due righe, spezzate dove risultano più equilibrate. */
export function splitTitle(text: string): string[] {
  const words = text.split(" ");
  let best = [text];
  let bestWidth = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const lines = [words.slice(0, index).join(" "), words.slice(index).join(" ")];
    const width = Math.max(...lines.map((line) => measureEm(line, 100)));
    if (width < bestWidth) {
      best = lines;
      bestWidth = width;
    }
  }
  return best;
}

export interface FittedLines {
  stretches: number[];
  /** Larghezza della riga più lunga, in em. */
  width: number;
}

export function fitLines(lines: readonly string[], targetEm: number): FittedLines {
  const stretches = lines.map((line) => stretchFor(line, targetEm));
  const width = Math.max(...lines.map((line, index) => measureEm(line, stretches[index] ?? 100)));
  return { stretches, width: Math.round(width * 1000) / 1000 };
}
