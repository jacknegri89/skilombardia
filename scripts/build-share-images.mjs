/**
 * Foto di anteprima dei link (WhatsApp, Facebook, X, Telegram…): 1200×630 in JPEG,
 * il formato che tutti leggono. Una per comprensorio e una per le pagine principali.
 *
 * Uso: npm run data:share
 * Impagina con Chrome o Edge già installati (CHROME_PATH per indicarne un altro).
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { layoutOf } from "../src/components/resort/layouts/assign.ts";
import { resorts } from "../src/data/resorts.ts";
import { formatNumber } from "../src/lib/format.ts";

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, "..");
const WORK = path.join(ROOT, ".cache", "share");
const OUT = path.join(ROOT, "public", "share");
const WIDTH = 1200;
const HEIGHT = 630;
const PER_SHEET = 13;
/** La finestra senza schermo di Chrome perde qualche riga in basso. */
const SPARE = 200;
const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

const readJson = async (file) => JSON.parse(await readFile(path.join(ROOT, file), "utf8"));
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

const photos = await readJson("src/data/photos.json");
const mark = await readJson("src/data/brand.json");
const displayFont = (await readFile(path.join(ROOT, "public/fonts/anybody-latin-wdth-normal.woff2"))).toString("base64");
const bodyFont = (await readFile(path.join(ROOT, "node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2"))).toString("base64");

function resortCard({ slug, short, area, province, km, min, max }) {
  const photo = photos[slug][0];
  const { palette } = layoutOf(slug);
  const facts = [`${area} (${province})`];
  if (km) {
    facts.push(`${formatNumber(km.total)} km di piste`);
  }
  facts.push(`${formatNumber(min)}–${formatNumber(max)} m`);
  return { name: slug, title: short, facts: facts.join("  ·  "), image: `public${photo.src}`, credit: `Foto: ${photo.author}, ${photo.license}`, ground: palette.tint, text: palette.onTint };
}

const MAP = { image: "scripts/share/mappa.webp", credit: "Contiene dati Copernicus Sentinel modificati (2026)", ground: "#10262f", text: "#eef3f4" };
const cards = [
  { ...MAP, name: "home", title: "35 comprensori, una mappa", facts: "Neve, meteo, skipass e webcam della Lombardia in 3D" },
  { ...MAP, name: "dove-scio", title: "Dove scio oggi?", facts: "Scegli partenza, livello e budget: ecco i comprensori adatti" },
  { ...MAP, name: "comprensori", title: "Tutti a confronto", facts: "Neve, skipass, piste e quote dei 35 comprensori lombardi" },
  { ...MAP, name: "quando", title: "Quando vado?", facts: "Il giorno migliore della settimana, comprensorio per comprensorio" },
  { ...MAP, name: "webcam", title: "Tutte le webcam", facts: "Le piste della Lombardia dal vivo, in una pagina sola" },
  { ...MAP, name: "stagionale", title: "Conviene lo stagionale?", facts: "Dici quante volte scii e vedi quando si ripaga" },
  { ...MAP, name: "uscita", title: "Si va a sciare", facts: "Posto, giorno, ritrovo, meteo e prezzo in un link per gli amici" },
  ...resorts.map(resortCard),
];

const cardHtml = ({ title, facts, image, credit, ground, text }) => `
<article style="background:${ground};color:${text}">
  <img class="photo" src="${pathToFileURL(path.join(ROOT, image))}">
  <p class="credit">${escape(credit)}</p>
  <div class="brand"><svg viewBox="0 4 64 55"><path fill="#e8412c" d="${mark.slope}"/><path fill="#10262f" d="${mark.shade}"/></svg><p><b>Ski</b><i>Lombardia</i></p></div>
  <div class="band"><h1><span>${escape(title)}</span></h1><p>${escape(facts)}</p></div>
</article>`;

const pageHtml = (items) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Display;src:url(data:font/woff2;base64,${displayFont});font-weight:100 900;font-stretch:50% 150%}
@font-face{font-family:Body;src:url(data:font/woff2;base64,${bodyFont});font-weight:100 900}
*{margin:0;box-sizing:border-box}
article{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;font-family:Body}
.photo{position:absolute;inset:0 0 auto;width:100%;height:414px;object-fit:cover;object-position:50% 45%}
.credit{position:absolute;right:0;top:384px;padding:4px 14px;height:30px;background:#10262f;color:#eef3f4;font-size:16px;line-height:22px}
.brand{position:absolute;left:0;top:0;display:flex;align-items:center;gap:16px;padding:22px 34px 22px 30px;background:#eef3f4;color:#10262f;font-family:Display;font-weight:900;text-transform:uppercase}
.brand svg{width:96px}.brand p{display:grid;line-height:.8}.brand b{font-size:62px;font-stretch:150%;letter-spacing:-.02em;color:#e8412c}.brand i{margin-top:9px;font-style:normal;font-size:30px;font-stretch:88%;letter-spacing:-.01em}
.band{position:absolute;inset:414px 0 0;display:grid;align-content:center;gap:14px;padding:0 44px}
h1{font:900 118px/.9 Display;font-stretch:125%;letter-spacing:-.035em;text-transform:uppercase;white-space:nowrap}
h1 span{display:inline-block}
.band p{font-size:35px;font-weight:650;line-height:1.2;white-space:nowrap}
</style>${items.map(cardHtml).join("")}
<script>
// Il titolo riempie la fascia senza mai uscirne: prima si restringe il carattere, poi il corpo.
document.fonts.ready.then(() => {
  for (const heading of document.querySelectorAll("h1")) {
    const line = heading.firstElementChild;
    let stretch = 150;
    let size = 118;
    heading.style.fontStretch = stretch + "%";
    while (line.offsetWidth > ${WIDTH - 88} && size > 60) {
      if (stretch > 80) { stretch -= 5; } else { size -= 2; }
      heading.style.fontStretch = stretch + "%";
      heading.style.fontSize = size + "px";
    }
  }
});
</script>`;

const browser = BROWSERS.find((file) => file && existsSync(file));
if (!browser) {
  throw new Error("Serve Chrome o Edge: indica il percorso in CHROME_PATH");
}
await mkdir(WORK, { recursive: true });
await mkdir(OUT, { recursive: true });

async function renderSheet(items, index) {
  const html = path.join(WORK, `foglio-${index}.html`);
  const shot = path.join(WORK, `foglio-${index}.png`);
  const profile = path.join(WORK, `profilo-${index}`);
  await writeFile(html, pageHtml(items));
  await run(browser, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${profile}`,
    `--window-size=${WIDTH},${HEIGHT * items.length + SPARE}`, "--virtual-time-budget=8000", `--screenshot=${shot}`, pathToFileURL(html).href,
  ], { timeout: 60_000 });
  await Promise.all(items.map(({ name }, row) =>
    sharp(shot).extract({ left: 0, top: row * HEIGHT, width: WIDTH, height: HEIGHT }).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(OUT, `${name}.jpg`))));
}

const sheets = [];
for (let i = 0; i < cards.length; i += PER_SHEET) {
  sheets.push(renderSheet(cards.slice(i, i + PER_SHEET), sheets.length));
}
await Promise.all(sheets);
await rm(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
console.log(`${cards.length} anteprime in public/share`);
