/**
 * Scarica da Wikimedia Commons le fotografie scelte a mano per ogni comprensorio,
 * le converte in WebP in public/photos e scrive i crediti in src/data/photos.json.
 *
 * Uso: npm run data:photos
 * Originali e metadati restano in .cache/photos: per aggiornarli basta cancellare la cartella.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_DIR = path.join(ROOT, ".cache", "photos");
const OUT_DIR = path.join(ROOT, "public", "photos");
const OUT_JSON = path.join(ROOT, "src", "data", "photos.json");

const API = "https://commons.wikimedia.org/w/api.php";
const USER_AGENT = "photo-fetch/1.0";
const MAX_WIDTH = 1920;
const QUALITY = 78;
const PAUSE_MS = 1600;
const MAX_ATTEMPTS = 6;
const TITLES_PER_QUERY = 20;
const FREE_LICENSE = /^(CC0|CC BY(-SA)? \d|Public domain|PDM)/i;

/** slug -> [titolo esatto su Commons, testo alternativo]. La prima foto fa da copertina. */
const PHOTOS = {
  "piani-di-bobbio": [
    ["Piani di bobbio piste.jpg", "Piste innevate ai Piani di Bobbio, con un rifugio fra gli abeti e le rocce dei Campelli sullo sfondo"],
    ["Zuccone Campelli.jpg", "Le pareti dello Zuccone Campelli sopra i pendii innevati dei Piani di Bobbio"],
  ],
  "foppolo-carona": [
    ["Foppolo winter.JPG", "Foppolo d'inverno visto dall'alto, con le case sparse nella valle coperta di neve"],
  ],
  madesimo: [
    ["Groppera e Canalone di Madesimo - panoramio.jpg", "Il Pizzo Groppera e il Canalone di Madesimo coperti di neve sotto un cielo sereno"],
    ["Groppera da Madesimo 02.jpg", "I versanti innevati del Groppera visti da Madesimo, dietro un cumulo di neve e arbusti spogli"],
  ],
  valmalenco: [
    ["Valmalenco - Cima Motta - panoramio.jpg", "Seggiovia e pista innevata a Cima Motta, in Valmalenco"],
    ["Panorama lago palù.jpg", "Il lago Palù fra i boschi di conifere, con le montagne della Valmalenco sullo sfondo"],
  ],
  livigno: [
    ["Alpine village landscape (Unsplash).jpg", "La piana di Livigno coperta di neve, con il paese in fondo fra due versanti"],
    ["Snow park Carosello 3000 - panoramio.jpg", "I salti dello snowpark del Carosello 3000, a Livigno, davanti a una cresta innevata"],
  ],
  bormio: [
    ["Bormio da lontano.jpg", "La conca di Bormio e il Monte Vallecetta, con le piste innevate che scendono fra i boschi"],
    [
      "Bormio Stelvio Ski Centre - Stelvio (ski course) - Discesa ibera di Milano Cortina 2026 - 7 febbraio 2026.jpg",
      "Il traguardo della pista Stelvio a Bormio con le tribune piene, il 7 febbraio 2026",
    ],
  ],
  "santa-caterina": [
    ["Cresta Sobretta with a cablecar.jpg", "Una cabina arriva alla stazione sulla Cresta Sobretta, sopra Santa Caterina Valfurva innevata"],
    ["Santa Caterina Valfurva.jpg", "Il centro di Santa Caterina Valfurva di sera, con i tetti coperti di neve e le finestre accese"],
  ],
  "ponte-di-legno-tonale": [
    ["Ghiacciao Presena 1 - panoramio.jpg", "Il ghiacciaio Presena coperto di neve sotto una cresta di roccia"],
    ["Ponte di Legno sjezdovka.jpg", "L'arrivo di una seggiovia sopra Ponte di Legno, con le montagne innevate oltre la valle"],
  ],
  aprica: [
    ["Aprica e le sue piste da sci.jpg", "Aprica vista dall'alto, con le piste che scendono fra i boschi fino al paese"],
  ],
  colere: [
    [
      "La parete nord della Presolana e il Rifugio Albani (2).jpg",
      "Il Rifugio Albani ai piedi della parete nord della Presolana, senza neve",
    ],
    ["Colere miniera Polzone.JPG", "Vecchi vagoncini arrugginiti davanti a un edificio della miniera di Polzone, a Colere"],
  ],
  "monte-pora": [
    ["Monte Pora 01.JPG", "La cima arrotondata del Monte Pora imbiancata di neve, sopra il bosco in ombra"],
  ],
  montecampione: [
    ["Montecampione.JPG", "Le case di Montecampione fra i boschi innevati, viste da lontano"],
  ],
  "cima-piazzi": [
    ["Isolaccia.jpg", "Il paese di Isolaccia, in Valdidentro, visto dall'alto fra prati e boschi in estate"],
  ],
  "passo-stelvio": [
    [
      "2017 Passo dello Stelvio - Stilfser Joch (2).jpg",
      "Il versante roccioso del Passo dello Stelvio con chiazze di neve estiva e i ghiacciai fra le nuvole",
    ],
  ],
  lizzola: [["Monte Sasna - panoramio.jpg", "La cresta innevata del Monte Sasna, sopra Lizzola"]],
  borno: [["Lago di lova borno 06.jpg", "Il lago di Lova fra i boschi di abeti sopra Borno, in estate"]],
  piazzatorre: [["20210825 Gremei.jpg", "Il Rifugio Gremei fra i prati estivi sopra Piazzatorre, con le Orobie sullo sfondo"]],
  teglio: [["Panorama di giorno Teglio.jpg", "Il paese di Teglio ai piedi del colle boscoso con la torre, davanti alle montagne della Valtellina"]],
  bagolino: [["Crocedomini sullo sfondo - panoramio.jpg", "Neve e larici sulle montagne di Bagolino, con Crocedomini sullo sfondo"]],
  maniva: [["Monte Maniva.jpg", "La cima del Monte Maniva innevata, con i cannoni da neve allineati ai suoi piedi"]],
  pescegallo: [["Pescegallo.jpg", "Gli impianti di Pescegallo fermi su un pendio innevato, in bianco e nero"]],
  "spiazzi-di-gromo": [["Gromo e frazioni.JPG", "Gromo e la frazione di Spiazzi visti dall'alto, fra i versanti della Val Seriana"]],
  "san-simone": [["Montepegherolo1.jpg", "La cresta innevata del Monte Pegherolo, sopra Valleve"]],
  "pian-del-poggio": [
    ["Rifugio Monte Chiappo - panoramio.jpg", "Il Monte Chiappo con il rifugio in cima, sopra i boschi dell'Appennino"],
  ],
  "val-palot": [["Nevicata in val Palot (Pisogne) - panoramio.jpg", "Abeti carichi di neve in Val Palot, sopra Pisogne"]],
  "pian-delle-betulle": [["Pian delle Betulle, Margno.jpg", "Il pianoro innevato del Pian delle Betulle visto dall'alto"]],
  "monte-poieto": [["Aviatico bidovia 01.jpg", "Le cabine rosse che salgono da Aviatico al Monte Poieto, in estate"]],
  presolana: [
    ["Castione Presolana Malga Presolana 02.JPG", "La Malga Presolana nella neve, con le cime della Presolana sullo sfondo"],
  ],
  selvino: [
    [
      "Selvino - visto dalla discesa del Monte Purito - 20220730 142920.jpg",
      "Selvino visto dal pendio del Monte Purito, in estate",
    ],
  ],
  "passo-forcora": [["Val Veddasca - Panorama (1).jpg", "I versanti boscosi della Val Veddasca"]],
  schilpario: [["Val di Scalve - fondovalle - panoramio.jpg", "Tracce di sci sulla neve nell'alta Val di Scalve, vicino a Schilpario"]],
  "lanzo-intelvi": [
    ["Panorama vom Monte Sighignola.jpg", "Il Lago di Lugano e la città visti dalla cima della Sighignola"],
  ],
  "alpe-cainallo": [
    ["Impianti sciistici di Cainallo.JPG", "Sciatori e skilift sulla pista del Cainallo, in una foto del febbraio 2009"],
  ],
  "conca-dell-alben": [["Conca Alben.jpg", "Le pareti del Monte Alben sopra i prati e gli impianti della Conca dell'Alben, in estate"]],
  "piani-di-artavaggio": [
    [
      "Vista su Monte Sodadura e Piani di Artavaggio (Lecco, Lombardia, Italia) 1649 m.s.l.m. innevati, con escursionisti - 2016-03-19.jpg",
      "Escursionisti sulla neve ai Piani di Artavaggio, con il Monte Sodadura sullo sfondo",
    ],
  ],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let lastRequest = 0;

/** Una richiesta alla volta, distanziata; `parse` può rifiutare una risposta 200 che contiene un errore. */
async function politeFetch(url, parse) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    await sleep(Math.max(0, lastRequest + PAUSE_MS - Date.now()));
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    const body = Buffer.from(await response.arrayBuffer());
    lastRequest = Date.now();

    if (response.ok) {
      const parsed = parse(body);
      if (parsed) {
        return parsed;
      }
    } else if (response.status !== 429 && response.status < 500) {
      throw new Error(`HTTP ${response.status}: ${url}`);
    }

    const retryAfter = Number(response.headers.get("retry-after")) || 0;
    const wait = Math.max(retryAfter * 1000, 5000 * 2 ** (attempt - 1));
    console.warn(`Tentativo ${attempt} fallito (HTTP ${response.status}), riprovo fra ${Math.round(wait / 1000)} s`);
    await sleep(wait);
  }
  throw new Error(`Troppi tentativi: ${url}`);
}

/** Commons segnala il sovraccarico con HTTP 200 e un campo `error` nel JSON. */
function parseApi(body) {
  const json = JSON.parse(body.toString("utf8"));
  if (json.error) {
    console.warn(`API: ${json.error.code}`);
    return null;
  }
  return json;
}

function plainText(html = "") {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;|&gt;/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchMetadata(titles) {
  const cacheFile = path.join(CACHE_DIR, "metadata.json");
  const metadata = {};
  if (existsSync(cacheFile)) {
    Object.assign(metadata, JSON.parse(await readFile(cacheFile, "utf8")));
  }

  const missing = titles.filter((title) => !metadata[title]);
  for (let start = 0; start < missing.length; start += TITLES_PER_QUERY) {
    const query = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      prop: "imageinfo",
      titles: missing
        .slice(start, start + TITLES_PER_QUERY)
        .map((title) => `File:${title}`)
        .join("|"),
      iiprop: "url|size|extmetadata",
      iiurlwidth: String(MAX_WIDTH),
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
    });
    const json = await politeFetch(`${API}?${query}`, parseApi);
    for (const page of json.query.pages) {
      const info = page.imageinfo?.[0];
      if (!info) {
        throw new Error(`File non trovato su Commons: ${page.title}`);
      }
      let download = info.url;
      if (info.width > MAX_WIDTH) {
        download = info.thumburl;
      }
      metadata[page.title.replace(/^File:/, "")] = {
        download,
        sourceUrl: info.descriptionurl,
        author: plainText(info.extmetadata.Artist?.value),
        license: plainText(info.extmetadata.LicenseShortName?.value),
        licenseUrl: info.extmetadata.LicenseUrl?.value ?? null,
      };
    }
    await writeFile(cacheFile, JSON.stringify(metadata, null, 2));
  }
  return metadata;
}

async function loadOriginal(name, url) {
  const file = path.join(CACHE_DIR, `${name}.jpg`);
  if (!existsSync(file)) {
    console.log(`Scarico ${name}`);
    await writeFile(file, await politeFetch(url, (body) => body));
  }
  return readFile(file);
}

/** Nome del file in cache legato al titolo, così riordinare l'elenco non scambia le foto. */
const cacheName = (title) => title.replace(/\.jpe?g$/i, "").replace(/[^\w-]+/g, "_").slice(0, 100);

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const titles = Object.values(PHOTOS).flatMap((list) => list.map(([title]) => title));
  const metadata = await fetchMetadata(titles);
  const photoMap = {};
  const written = new Set();

  for (const [slug, list] of Object.entries(PHOTOS)) {
    photoMap[slug] = [];
    for (const [index, [title, alt]] of list.entries()) {
      const info = metadata[title];
      if (!info) {
        throw new Error(`Metadati mancanti: ${title}`);
      }
      if (!FREE_LICENSE.test(info.license) || !info.author) {
        throw new Error(`Licenza o autore non utilizzabili per ${title}: ${info.license} / ${info.author}`);
      }

      const fileName = `${slug}-${index + 1}.webp`;
      const original = await loadOriginal(cacheName(title), info.download);
      const output = await sharp(original)
        .rotate()
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toFile(path.join(OUT_DIR, fileName));

      written.add(fileName);
      photoMap[slug].push({
        src: `/photos/${fileName}`,
        width: output.width,
        height: output.height,
        alt,
        author: info.author,
        license: info.license,
        licenseUrl: info.licenseUrl,
        sourceUrl: info.sourceUrl,
      });
    }
  }

  for (const file of await readdir(OUT_DIR)) {
    if (file.endsWith(".webp") && !written.has(file)) {
      await rm(path.join(OUT_DIR, file));
    }
  }

  await writeFile(OUT_JSON, `${JSON.stringify(photoMap, null, 2)}\n`);
  console.log(`${written.size} foto scritte in public/photos`);
}

await main();
