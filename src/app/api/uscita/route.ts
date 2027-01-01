import { readAnswer, readGroup } from "@/lib/outing";
import { addDays } from "@/lib/days";
import { todayInItaly } from "@/lib/snow";
import { createLimit } from "@/server/limit";
import { fromThisSite, readBody, refuse, visitorOf } from "@/server/request";
import { guestsOf } from "@/server/uscite/archive";
import { join, leave } from "@/server/uscite/service";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 3600_000;
const FARTHEST_DAYS = 370;
/** Gli amici in macchina escono spesso dallo stesso indirizzo. */
const insisting = createLimit(60, 10 * 60_000);
/**
 * Il piano gratuito concede 10.000 letture e 2.000 scritture al mese, in comune con gli avvisi neve:
 * superarle fermerebbe per 30 giorni anche quelli.
 */
const readsSpent = createLimit(250, DAY_MS);
const writesSpent = createLimit(50, DAY_MS);
const FULL = "Per oggi il sito non può salvare altre risposte";

function blocked(request: Request): Response | null {
  if (!fromThisSite(request)) {
    return refuse("Richiesta non valida", 403);
  }
  if (insisting(visitorOf(request))) {
    return refuse("Troppe richieste: riprova fra qualche minuto", 429);
  }
  return null;
}

/** Un'uscita passata è già stata dimenticata: non si riapre. */
function inSeason(date: string): boolean {
  const today = todayInItaly();
  return date >= today && date <= addDays(today, FARTHEST_DAYS);
}

async function answer(work: () => Promise<string[] | null>): Promise<Response> {
  try {
    const names = await work();
    if (!names) {
      return refuse("Il gruppo è al completo", 409);
    }
    return Response.json({ names }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("Risposte a un'uscita non disponibili", error);
    return refuse("Archivio non disponibile", 502);
  }
}

/** Legge chi viene. È una POST perché il codice del gruppo non finisca negli indirizzi registrati. */
export async function POST(request: Request) {
  const stop = blocked(request);
  if (stop) {
    return stop;
  }
  const wanted = readGroup(await readBody(request));
  if (!wanted || !inSeason(wanted.date)) {
    return refuse("Uscita non valida", 400);
  }
  if (readsSpent("tutti")) {
    return refuse(FULL, 503);
  }
  return answer(async () => Object.values((await guestsOf(wanted.date, wanted.group).read()).content));
}

export async function PUT(request: Request) {
  const stop = blocked(request);
  if (stop) {
    return stop;
  }
  const wanted = readAnswer(await readBody(request));
  if (!wanted?.name || !inSeason(wanted.date)) {
    return refuse("Risposta non valida", 400);
  }
  if (writesSpent("tutti")) {
    return refuse(FULL, 503);
  }
  return answer(() => join(guestsOf(wanted.date, wanted.group), wanted.token, wanted.name));
}

export async function DELETE(request: Request) {
  const stop = blocked(request);
  if (stop) {
    return stop;
  }
  const wanted = readAnswer(await readBody(request));
  if (!wanted || !inSeason(wanted.date)) {
    return refuse("Risposta non valida", 400);
  }
  if (writesSpent("tutti")) {
    return refuse(FULL, 503);
  }
  return answer(() => leave(guestsOf(wanted.date, wanted.group), wanted.token));
}
