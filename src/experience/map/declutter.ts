/** Quanto racconta un segnaposto: nome e valore, solo il valore, oppure un punto. */
export type Detail = "nome" | "valore" | "punto";

export interface Tag {
  /** Centro dell'etichetta sullo schermo, in pixel. */
  x: number;
  y: number;
  /** Larghezza con il nome e larghezza del solo valore. */
  full: number;
  short: number;
  above: number;
  below: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const GAP = 5;

function boxOf({ x, y, above, below }: Tag, width: number): Box {
  return { left: x - width / 2 - GAP, right: x + width / 2 + GAP, top: y - above, bottom: y + below };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Le etichette arrivano in ordine di importanza: chi non trova posto rinuncia al nome, poi al valore. */
export function declutter(tags: readonly Tag[]): Detail[] {
  const taken: Box[] = [];
  return tags.map((tag) => {
    for (const [detail, width] of [["nome", tag.full], ["valore", tag.short]] as const) {
      const box = boxOf(tag, width);
      if (!taken.some((other) => overlaps(box, other))) {
        taken.push(box);
        return detail;
      }
    }
    return "punto";
  });
}
