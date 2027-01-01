import { getDocument, VerbosityLevel } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Scarto verticale, in punti, entro cui due scritte stanno sulla stessa riga. */
const SAME_LINE = 3;

function linesOf(items) {
  const lines = [];
  const words = items.filter(({ str }) => str?.trim()).map(({ str, transform }) => ({ text: str.trim(), x: transform[4], y: transform[5] }));
  for (const word of words.toSorted((a, b) => b.y - a.y)) {
    const last = lines.at(-1);
    if (last && last.y - word.y <= SAME_LINE) {
      last.words.push(word);
    } else {
      lines.push({ y: word.y, words: [word] });
    }
  }
  return lines.map((line) => line.words.toSorted((a, b) => a.x - b.x).map(({ text }) => text).join(" "));
}

/** Testo di un PDF riga per riga, da sinistra a destra: le colonne di un listino restano nel loro ordine, su ogni sistema. */
export async function readPdf(bytes) {
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: VerbosityLevel.ERRORS, useSystemFonts: true });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const { items } = await (await pdf.getPage(number)).getTextContent();
      pages.push(linesOf(items).join("\n"));
    }
    return pages.join("\n").replaceAll(/[^\S\n]+/g, " ");
  } finally {
    await task.destroy();
  }
}
