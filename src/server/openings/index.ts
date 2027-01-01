import "server-only";
import { resorts } from "@/data/resorts";
import type { Opening, OpeningProblem, OpeningsData } from "@/lib/openings";
import { problemOf } from "./health";
import { SOURCES } from "./sources";

const REFRESH_SECONDS = 1200;
const TIMEOUT_MS = 9000;
/** Una copia più vecchia non racconta più la giornata: si rilegge la pagina. */
const OLD_MS = 3 * 60 * 60 * 1000;
const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; SkiLombardia)", "accept-language": "it" };

interface Page {
  html: string;
  read: string;
}

async function download(url: string, init: RequestInit): Promise<Page> {
  const response = await fetch(url, { ...init, headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const sent = Date.parse(response.headers.get("date") ?? "");
  let read = new Date();
  if (sent > 0 && sent < read.getTime()) {
    read = new Date(sent);
  }
  return { html: await response.text(), read: read.toISOString() };
}

async function readPage(url: string, fresh: boolean): Promise<Page> {
  if (fresh) {
    return download(url, { cache: "no-store" });
  }
  const page = await download(url, { next: { revalidate: REFRESH_SECONDS } });
  if (Date.now() - Date.parse(page.read) < OLD_MS) {
    return page;
  }
  return download(url, { cache: "no-store" });
}

interface Reading {
  opening: Opening | null;
  problem: OpeningProblem | null;
}

async function readOpening(slug: string, pages: Map<string, Promise<Page>>): Promise<Reading> {
  const { url, parse, only } = SOURCES[slug]!;
  let page: Page;
  try {
    page = await pages.get(url)!;
  } catch (error) {
    console.error(`Aperture non lette, il sito non risponde: ${slug}`, error);
    return { opening: null, problem: "sito" };
  }
  try {
    const parsed = parse(page.html);
    const problem = problemOf(parsed, only);
    if (problem) {
      console.error(`Aperture da sistemare (${problem}): ${slug}`);
    }
    if (problem === "pagina") {
      return { opening: null, problem };
    }
    return { opening: { ...parsed, source: url, read: page.read }, problem };
  } catch (error) {
    console.error(`Aperture non lette, pagina cambiata: ${slug}`, error);
    return { opening: null, problem: "pagina" };
  }
}

/** Ogni pagina si scarica una volta sola, anche quando serve a due comprensori. `fresh` salta la copia in memoria. */
export async function loadOpenings({ fresh = false } = {}): Promise<OpeningsData> {
  const slugs = resorts.map(({ slug }) => slug).filter((slug) => slug in SOURCES);
  const pages = new Map([...new Set(slugs.map((slug) => SOURCES[slug]!.url))].map((url) => [url, readPage(url, fresh)]));
  // Gli errori si gestiscono comprensorio per comprensorio, più sotto.
  for (const page of pages.values()) {
    page.catch(() => undefined);
  }
  const entries = await Promise.all(slugs.map(async (slug) => [slug, await readOpening(slug, pages)] as const));
  return {
    updated: new Date().toISOString(),
    resorts: Object.fromEntries(entries.map(([slug, { opening }]) => [slug, opening])),
    problems: Object.fromEntries(entries.flatMap(([slug, { problem }]) => (problem && [[slug, problem]]) || [])),
  };
}
