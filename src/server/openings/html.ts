/** Lettura minima dell'HTML dei gestori: righe di testo e righe di tabella, senza eseguire nulla. */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", agrave: "à", egrave: "è", eacute: "é", igrave: "ì", ograve: "ò", ugrave: "ù", euro: "€" };
const HIDDEN = /<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi;
const BLOCK = /<\/?(p|div|li|ul|ol|tr|td|th|table|section|article|header|footer|h[1-6]|br|dt|dd|dl|figure|a|button)\b[^>]*>/gi;

function decode(text: string): string {
  return text.replaceAll(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    let point = Number.NaN;
    if (/^#x/i.test(code)) {
      point = Number.parseInt(code.slice(2), 16);
    } else if (code.startsWith("#")) {
      point = Number(code.slice(1));
    }
    if (point > 0 && point < 0x11_00_00) {
      return String.fromCodePoint(point);
    }
    return ENTITIES[code.toLowerCase()] ?? entity;
  });
}

export function textOf(html: string): string {
  return decode(html.replaceAll(HIDDEN, " ").replaceAll(/<[^>]*>/g, " ")).replaceAll(/[\s\u200B]+/g, " ").trim();
}

/** Un elemento per blocco visibile, nell'ordine della pagina. */
export function linesOf(html: string): string[] {
  return html
    .replaceAll(HIDDEN, " ")
    .replaceAll(/[\r\n]+/g, " ")
    .replaceAll(BLOCK, "\n")
    .split("\n")
    .map(textOf)
    .filter(Boolean);
}

/** Testo delle celle di ogni riga; le tabelle restano separate. */
export function tablesOf(html: string): string[][][] {
  return [...html.replaceAll(HIDDEN, " ").matchAll(/<table\b[\s\S]*?<\/table\s*>/gi)].map(([table]) =>
    [...table.matchAll(/<tr\b[\s\S]*?(?=<tr\b|<\/table)/gi)].map(([row]) => [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)(?=<t[dh]\b|<\/tr|<\/table|$)/gi)].map(([, cell]) => textOf(cell ?? ""))),
  );
}
