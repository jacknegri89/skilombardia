/**
 * Apre ogni pagina del sito a molti formati e segnala testi tagliati, sovrapposti, spezzati o fuori schermo.
 * Prova anche la mappa con i suoi pannelli, il motore di Safari, Firefox e il testo ingrandito dal telefono.
 *
 * Uso: npm run check:layout                          tutto, sulla build in locale
 *      npm run check:layout -- --motore webkit       un solo motore (chromium, webkit, firefox)
 *      npm run check:layout -- --testo 130           un solo ingrandimento, in percentuale
 *      npm run check:layout -- --solo mappa          solo pagine o solo mappa
 *      npm run check:layout -- --pagina /dove-scio   una pagina
 *      npm run check:layout -- --parte 1/3           un terzo di pagine e formati, per dividere il lavoro
 *      npm run check:layout -- --indirizzo https://skilombardia.vercel.app
 *      npm run check:layout -- --foto                salva le schermate della mappa in .cache/layout
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { assertTextScale, contextOptions, engineLabel, engineNames, launch, setTextScale } from "./lib/layout/browsers.mjs";
import * as formats from "./lib/layout/formats.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PROBE = path.join(ROOT, "scripts", "lib", "layout", "probe.js");
const SHOTS = path.join(ROOT, ".cache", "layout");
const LOCAL = "http://localhost:9000";
/** Un invito per un giorno futuro: solo quelli mostrano meteo e risposte. */
const OUTING_DAY = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
const EXTRA_PAGES = ["/stato", "/preferiti", "/offline", `/uscita/livigno#giorno=${OUTING_DAY}&ora=07:30&ritrovo=Parcheggio+del+casello+di+Dalmine,+davanti+al+distributore&gruppo=controllo-formati-0000`, "/uscita/ponte-di-legno", "/pagina-che-non-esiste"];
const PAGE_WORKERS = 4;
const MAP_WORKERS = 2;
/** Preferiti e avvisi già visti, per misurare le pagine piene e non quelle vuote. */
const SAVED = JSON.stringify({
  state: { vehicle: "gatto", collected: [], favourites: ["colere", "livigno", "madesimo", "ponte-di-legno"], snowSeen: "" },
  version: 0,
});

const { values: options } = parseArgs({
  options: {
    indirizzo: { type: "string", default: LOCAL },
    motore: { type: "string" },
    testo: { type: "string" },
    solo: { type: "string" },
    pagina: { type: "string" },
    parte: { type: "string", default: "1/1" },
    foto: { type: "boolean", default: false },
  },
});
const base = options.indirizzo.replace(/\/$/, "");

if (options.motore && !engineNames.includes(options.motore)) throw new Error(`Motore sconosciuto: ${options.motore}. Scegli fra ${engineNames.join(", ")}.`);
if (options.solo && !["pagine", "mappa"].includes(options.solo)) throw new Error("--solo accetta pagine oppure mappa.");

const [part, parts] = options.parte.split("/").map(Number);
if (!(part >= 1 && part <= parts)) throw new Error("--parte si scrive 1/3, 2/3, 3/3.");
const ownShare = (items) => items.filter((_, index) => index % parts === part - 1);

const PASSES = [
  { engine: "chromium", scale: 1, pages: [...formats.PHONES, ...formats.LANDSCAPE_AND_TABLETS, ...formats.COMPUTERS], map: formats.MAP },
  { engine: "webkit", scale: 1, pages: formats.APPLE, map: formats.MAP_APPLE },
  { engine: "firefox", scale: 1, pages: formats.FIREFOX, map: [] },
  { engine: "chromium", scale: 1.3, pages: formats.LARGE_TEXT, map: formats.MAP_LARGE_TEXT },
  { engine: "chromium", scale: 2, pages: formats.LARGE_TEXT, map: formats.MAP_LARGE_TEXT },
];

const chosen = PASSES.filter(({ engine, scale }) => {
  if (options.motore && engine !== options.motore) return false;
  return !options.testo || scale === Number(options.testo) / 100;
});
if (!chosen.length) throw new Error("Nessuna prova corrisponde alle opzioni: il testo si prova al 100, 130 e 200, ingrandito solo con chromium.");

const titleOf = ({ engine, scale }) => `${engineLabel(engine)}, testo ${Math.round(scale * 100)}%`;
const answers = async () => {
  try {
    await fetch(base, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
};

/** Usa il sito già acceso; se non c'è, accende la build e la spegne alla fine. */
async function startSite() {
  if (await answers()) return () => {};
  if (base !== LOCAL) throw new Error(`${base} non risponde.`);
  if (!existsSync(path.join(ROOT, ".next", "BUILD_ID"))) throw new Error("Manca la build: npm run build.");
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "9000"], { cwd: ROOT, stdio: "ignore" });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (await answers()) return () => server.kill();
  }
  server.kill();
  throw new Error("La build non si è accesa in 20 secondi.");
}

async function listPages() {
  if (options.pagina) return [options.pagina];
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)/g)].map((match) => new URL(match[1]).pathname);
  return ownShare([...new Set([...paths.filter((item) => item !== "/"), ...EXTRA_PAGES])]);
}

/** Difetti di una passata, raggruppati: lo stesso testo rotto su dieci formati è un difetto solo. */
function createReport() {
  const defects = new Map();
  let views = 0;
  return {
    add(place, [width, height], found) {
      views += 1;
      for (const message of found) {
        const defect = defects.get(message) ?? { places: new Set(), sizes: new Set() };
        defect.places.add(place);
        defect.sizes.add(`${width}x${height}`);
        defects.set(message, defect);
      }
    },
    get views() { return views; },
    get defects() { return defects; },
  };
}

const shorten = (items, limit) => {
  const list = [...items];
  const rest = list.length - limit;
  if (rest <= 0) return list.join(" ");
  return `${list.slice(0, limit).join(" ")} e altri ${rest}`;
};

async function openContext(browser, { engine, scale }, size, extra = {}) {
  const context = await browser.newContext({ ...contextOptions(engine, size, formats.isTouch(size)), ...extra });
  await context.addInitScript({ path: PROBE });
  const page = await context.newPage();
  if (scale !== 1) await setTextScale(page, scale);
  return { context, page };
}

async function checkPages(browser, pass, pages, report) {
  const touch = pass.pages.filter(formats.isTouch);
  const wide = pass.pages.filter((size) => !formats.isTouch(size));
  const jobs = [touch, wide].filter((sizes) => sizes.length).flatMap((sizes) => pages.map((url) => ({ url, sizes })));

  const work = async () => {
    const open = new Map();
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { url, sizes } = job;
      if (!open.has(sizes)) {
        const opened = await openContext(browser, pass, sizes[0], { reducedMotion: "reduce" });
        await opened.context.addInitScript((saved) => localStorage.setItem("skilombardia", saved), SAVED);
        open.set(sizes, opened);
      }
      const { page } = open.get(sizes);
      try {
        await page.goto(base + url, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(700);
        if (pass.scale !== 1) await assertTextScale(page, pass.scale);
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(120);
          report.add(url, [width, height], await page.evaluate(() => window.layoutProbe.page()));
        }
      } catch (error) {
        report.add(url, sizes[0], [`NON CONTROLLATA: ${error.message.split("\n")[0]}`]);
      }
    }
    await Promise.all([...open.values()].map(({ context }) => context.close()));
  };
  await Promise.all(Array.from({ length: PAGE_WORKERS }, work));
}

const press = (locator) => locator.first().evaluate((button) => button.click());

/** I passi di chi usa la mappa; ognuno lascia lo schermo in uno stato da misurare. */
const MAP_STEPS = [
  {
    name: "entrata",
    async open(page) {
      await page.goto(`${base}/`);
      await page.getByRole("button", { name: "Apri la mappa 3D" }).waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1300);
    },
  },
  {
    name: "mappa",
    async open(page) {
      await press(page.getByRole("button", { name: "Apri la mappa 3D" }));
      await page.waitForTimeout(4500);
    },
  },
  {
    name: "tappa",
    async open(page) {
      await press(page.locator("nav[aria-label='Tutti i comprensori'] button", { hasText: "Santa Caterina" }));
      await page.waitForTimeout(4200);
    },
  },
  {
    name: "giro",
    async open(page) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(900);
      await press(page.getByRole("button", { name: "Fai il giro" }));
      await page.waitForTimeout(3200);
    },
  },
  {
    name: "spille",
    async open(page) {
      await press(page.getByRole("button", { name: "Esci dal giro" }));
      await page.waitForTimeout(700);
      await press(page.getByRole("button", { name: /collezione/ }));
      await page.waitForTimeout(1700);
    },
  },
];

async function checkMap(browser, pass, report) {
  const sizes = ownShare(pass.map);
  const work = async () => {
    for (let size = sizes.shift(); size; size = sizes.shift()) {
      const { context, page } = await openContext(browser, pass, size);
      for (const { name, open } of MAP_STEPS) {
        try {
          await open(page);
          const checkPanels = ["mappa", "tappa", "giro"].includes(name);
          report.add(name, size, await page.evaluate((settings) => window.layoutProbe.screen(settings), { checkPanels }));
          if (options.foto) await page.screenshot({ path: path.join(SHOTS, `${pass.engine}-${pass.scale * 100}-${size.join("x")}-${name}.png`) });
        } catch (error) {
          report.add(name, size, [`NON CONTROLLATA: ${error.message.split("\n")[0]}`]);
          break;
        }
      }
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: MAP_WORKERS }, work));
}

const started = Date.now();
const stopSite = await startSite();
let total = 0;
try {
  if (options.foto) await mkdir(SHOTS, { recursive: true });
  const pages = await listPages();
  for (const pass of chosen) {
    const report = createReport();
    const browser = await launch(pass.engine);
    try {
      if (options.solo !== "mappa") await checkPages(browser, pass, pages, report);
      if (options.solo !== "pagine" && !options.pagina) await checkMap(browser, pass, report);
    } finally {
      await browser.close();
    }
    total += report.defects.size;
    console.log(`${titleOf(pass)}: ${report.views} viste, ${report.defects.size} difetti`);
    for (const [message, { places, sizes }] of report.defects) {
      console.log(`  ${message} | ${shorten(places, 3)} | ${shorten(sizes, 5)}`);
    }
  }
} finally {
  stopSite();
}
console.log(`${total} difetti in ${Math.round((Date.now() - started) / 1000)} secondi`);
if (total) process.exitCode = 1;
