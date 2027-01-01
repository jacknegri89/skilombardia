/**
 * Rilegge listini e date di apertura dalle fonti e aggiorna src/data. Lo lancia ogni giorno .github/workflows/dati.yml.
 *
 *   node scripts/update-data.mjs                  (aggiorna i file se qualcosa è cambiato)
 *   node scripts/update-data.mjs --dry            (mostra che cosa farebbe, senza scrivere)
 *   node scripts/update-data.mjs --links          (controlla anche che collegamenti e webcam esistano ancora)
 *   node scripts/update-data.mjs --report da-rivedere.md
 *
 * Un prezzo che non si trova o non è credibile non entra: resta quello di prima e finisce nell'elenco da rivedere.
 * I PDF si leggono con pdftotext (poppler-utils).
 */
import { execFile } from "node:child_process";
import { appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { linesOf } from "../src/server/openings/html.ts";
import { deadLinks } from "./lib/dead-links.mjs";
import { mergeOpenings, readOpenings } from "./lib/opening-dates.mjs";
import { applyPrices, priceAt, seasonIn, seasonOn } from "./lib/price-reader.mjs";
import { RECIPES, WATCHED } from "./lib/price-recipes.mjs";

const SKIPASS = new URL("../src/data/skipass.json", import.meta.url);
const OPENINGS = new URL("../src/data/openings.json", import.meta.url);
const SEEN = new URL("./lib/watched.json", import.meta.url);
const OPENINGS_PAGE = "https://panoramamontagna.com/sci/regioni/lombardia";
const USER_AGENT = "Mozilla/5.0 (compatible; SkiLombardia)";
const ATTEMPTS = 3;
const MAX_BYTES = 15_000_000;
/** Ogni quanti giorni riscrivere la data del controllo se nessun prezzo è cambiato. */
const REFRESH_DAYS = 7;
/** Una pagina che non risponde è un guasto passeggero; dopo due settimane va guardata. */
const SILENT_DAYS = 14;
/** Da novembre i listini nuovi sono usciti. */
const LISTS_OUT = "11-01";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
const run = promisify(execFile);
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const daysSince = (day) => Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
const reasonOf = (error) => error.cause?.code ?? error.message;

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const body = Buffer.from(await response.arrayBuffer());
      if (body.length > MAX_BYTES) {
        throw new Error("risposta troppo grande");
      }
      return body;
    } catch (error) {
      if (attempt === ATTEMPTS) {
        throw error;
      }
      await new Promise((done) => setTimeout(done, attempt * 3000));
    }
  }
}

/** Più comprensori leggono la stessa pagina: si scarica una volta sola. */
const downloads = new Map();
function pageOf(url) {
  if (!downloads.has(url)) {
    downloads.set(url, download(url));
  }
  return downloads.get(url);
}
const htmlOf = async (url) => (await pageOf(url)).toString("utf8");

async function pdfText(url) {
  const folder = await mkdtemp(path.join(tmpdir(), "listino-"));
  try {
    const file = path.join(folder, "listino.pdf");
    await writeFile(file, await pageOf(url));
    const { stdout } = await run("pdftotext", ["-layout", "-enc", "UTF-8", file, "-"], { timeout: 30_000, maxBuffer: MAX_BYTES });
    return stdout.replaceAll(/[^\S\n]+/g, " ");
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Il PDF collegato alla pagina, solo se sta sullo stesso sito. */
function findPdf(html, page, pattern) {
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => URL.parse(href.replaceAll("&amp;", "&"), page));
  const found = links.find((link) => link?.protocol === "https:" && link.host === new URL(page).host && pattern.test(link.pathname));
  return found?.href ?? null;
}

async function readList(resort, recipe) {
  const page = recipe.page ?? resort.ticketsUrl;
  const html = await htmlOf(page);
  const text = linesOf(html).join("\n");
  let pdf = "";
  let pdfUrl = null;
  if (recipe.pdfLink) {
    pdfUrl = findPdf(html, page, recipe.pdfLink);
    if (!pdfUrl) {
      return { euros: resort.prices.map(() => null), season: null, source: page };
    }
    pdf = await pdfText(pdfUrl);
  }
  const euros = recipe.prices.map((step) => {
    if (step.pdf) {
      return priceAt(pdf, step, true);
    }
    return priceAt(text, step);
  });
  let source = page;
  if (recipe.prices.every((step) => step.pdf)) {
    source = pdfUrl;
  }
  let season = null;
  if (recipe.season) {
    season = seasonIn(text, recipe.season) ?? seasonIn(pdf, recipe.season);
  }
  if (recipe.year) {
    season = recipe.year.exec(text)?.[1] ?? null;
  }
  return { euros, season, source };
}

const skipass = await readJson(SKIPASS);
const openings = await readJson(OPENINGS);
const seen = await readJson(SEEN);
const changes = [];
/** Per comprensorio: che cosa deve guardare una persona. */
const review = [];

const readings = await Promise.allSettled(Object.entries(RECIPES).map(([slug, recipe]) => readList(skipass[slug], recipe)));
const nextSkipass = { ...skipass };
for (const [i, slug] of Object.keys(RECIPES).entries()) {
  const before = skipass[slug];
  const reading = readings[i];
  if (reading.status === "rejected") {
    console.log(`${slug}: non letto (${reasonOf(reading.reason)})`);
    if (daysSince(before.checked) > SILENT_DAYS) {
      review.push({ slug, url: before.ticketsUrl, text: `il listino non si legge dal ${before.checked} (${reasonOf(reading.reason)})` });
    }
    continue;
  }
  const { resort, problems } = applyPrices(before, reading.value, today);
  review.push(...problems.map((text) => ({ slug, url: reading.value.source, text })));
  nextSkipass[slug] = resort;
  const moved = resort.prices.filter(({ euro }, k) => euro !== before.prices[k].euro).map(({ label, euro }) => `${label} ${euro} €`);
  if (moved.length > 0 || resort.season !== before.season) {
    changes.push(slug);
  }
  let outcome = "invariato";
  if (problems.length > 0) {
    outcome = problems.join("; ");
  } else if (moved.length > 0) {
    outcome = moved.join("; ");
  }
  console.log(`${slug}: ${resort.season}, ${outcome}`);
}

await Promise.all(Object.entries(WATCHED).map(async ([slug, { page, part }]) => {
  try {
    const found = [...new Set((await htmlOf(page)).match(part) ?? [])].toSorted().join(" ");
    console.log(`${slug}: da guardare a mano, ${found || "nessun segno del listino"}`);
    if (found !== seen[slug]) {
      // Resta nell'elenco finché una persona non aggiorna watched.json insieme ai prezzi.
      review.push({ slug, url: page, text: "il listino pubblicato come immagine o modulo è cambiato: va riletto a mano" });
    }
  } catch (error) {
    console.log(`${slug}: non letto (${reasonOf(error)})`);
  }
}));
const byHand = Object.entries(skipass).filter(([slug, { prices }]) => prices.length > 0 && !RECIPES[slug]);
if (today.slice(5) >= LISTS_OUT) {
  for (const [slug, { season, ticketsUrl }] of byHand) {
    if (season < seasonOn(today)) {
      review.push({ slug, url: ticketsUrl, text: `il sito mostra ancora il listino ${season}: va aggiornato a mano` });
    }
  }
}

let nextOpenings = openings;
try {
  const merged = mergeOpenings(openings, readOpenings(await htmlOf(OPENINGS_PAGE)), today);
  nextOpenings = merged.openings;
  review.push(...merged.problems.map((text) => ({ slug: "date di apertura", url: OPENINGS_PAGE, text })));
} catch (error) {
  console.log(`date di apertura: non lette (${reasonOf(error)})`);
  if (daysSince(openings.checked) > SILENT_DAYS) {
    review.push({ slug: "date di apertura", url: OPENINGS_PAGE, text: `non si leggono dal ${openings.checked} (${reasonOf(error)})` });
  }
}
const datesMoved = JSON.stringify(nextOpenings.dates) !== JSON.stringify(openings.dates) || nextOpenings.season !== openings.season;
if (datesMoved) {
  changes.push("date di apertura");
}
console.log(`date di apertura: ${nextOpenings.season}, ${Object.keys(nextOpenings.dates).length} date`);

if (args.includes("--links")) {
  review.push(...await deadLinks(skipass, USER_AGENT));
}

const oldest = Object.keys(RECIPES).map((slug) => skipass[slug].checked).toSorted()[0];
const stale = daysSince(oldest) >= REFRESH_DAYS && Object.keys(RECIPES).some((slug) => nextSkipass[slug].checked > oldest);
const write = changes.length > 0 || stale;
if (write && !dry) {
  await writeFile(SKIPASS, `${JSON.stringify(nextSkipass, null, 1)}\n`);
  await writeFile(OPENINGS, `${JSON.stringify(nextOpenings, null, 1)}\n`);
}

const lines = review.map(({ slug, url, text }) => `- **${slug}**: ${text}. [Pagina](${url})`);
console.log(`\n${changes.length} aggiornamenti (${changes.join(", ") || "nessuno"}); ${lines.length} cose da rivedere`);
console.log(lines.join("\n"));
if (args.includes("--report")) {
  let report = "";
  if (lines.length > 0) {
    report = `Il controllo automatico del ${today} non ha potuto aggiornare questi dati. Sul sito restano i valori precedenti.\n\n${lines.join("\n")}\n\nCome si correggono: \`docs/dati.md\`. Questa segnalazione si aggiorna da sola e si chiude quando l'elenco è vuoto.\n`;
  }
  await writeFile(args[args.indexOf("--report") + 1], report);
}
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `titolo=Dati: ${changes.join(", ") || "listini ricontrollati"}\n`);
}
