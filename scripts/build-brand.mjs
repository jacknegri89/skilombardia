// Icone del sito e dell'app dal marchio in src/data/brand.json.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const RED = "#e8412c";
const SNOW = "#eef3f4";
const INK = "#10262f";
const mark = JSON.parse(await readFile("src/data/brand.json", "utf8"));

/** `scale` è la parte del quadrato occupata dal marchio, `radius` l'angolo su 64. */
function icon({ scale, radius }) {
  const offset = (64 - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="${RED}"/><g transform="translate(${offset} ${offset}) scale(${scale})"><path fill="${SNOW}" d="${mark.slope}"/><path fill="${INK}" d="${mark.shade}"/></g></svg>`;
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 64) }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** Un .ico può contenere direttamente un PNG: intestazione da 6 byte più una voce da 16. */
function ico(image, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(image.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, image]);
}

const rounded = icon({ scale: 0.78, radius: 14 });
const full = icon({ scale: 0.68, radius: 0 });
// Android ritaglia l'icona: il marchio deve stare nel cerchio centrale.
const maskable = icon({ scale: 0.54, radius: 0 });

await Promise.all([
  writeFile("src/app/icon.svg", rounded),
  png(rounded, 48).then((image) => writeFile("src/app/favicon.ico", ico(image, 48))),
  png(full, 180).then((image) => writeFile("src/app/apple-icon.png", image)),
  png(rounded, 192).then((image) => writeFile("public/icons/icon-192.png", image)),
  png(rounded, 512).then((image) => writeFile("public/icons/icon-512.png", image)),
  png(maskable, 512).then((image) => writeFile("public/icons/maskable-512.png", image)),
]);
console.log("Icone scritte");
