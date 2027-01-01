import { createHash } from "node:crypto";
import { resorts } from "@/data/resorts";
import { daysBetween } from "@/lib/days";
import type { MeteoData } from "@/lib/meteo";
import { isRunning, type OpeningsData } from "@/lib/openings";
import { openingMessage, snowMessage, welcome, type PushMessage, type PushRequest } from "@/lib/push";
import { ALERT_CM, snowAlerts, THRESHOLDS } from "@/lib/snow";
import { change, type Store } from "@/server/store";

/** Un file solo: il piano gratuito conta le operazioni, non i byte. */
export interface Archive {
  subscribers: Record<string, PushRequest>;
  /** Ultimo giorno in cui ogni comprensorio era in allerta neve, per soglia (vedi alertMark). */
  lastAlert: Record<string, string>;
  /** Da che giorno ogni comprensorio risulta tutto chiuso; chi ha impianti aperti non compare. */
  closedSince?: Record<string, string>;
}

/** "sparito": il browser ha revocato l'iscrizione. */
export type Delivery = "consegnato" | "sparito" | "errore";
export type Send = (to: PushRequest, message: PushMessage) => Promise<Delivery>;

export const MAX_SUBSCRIBERS = 2000;
const SENT_TOGETHER = 20;
/** Una previsione che oscilla attorno alla soglia non deve far ripartire l'avviso. */
const QUIET_DAYS = 2;
/** Chi apre solo nel fine settimana resta chiuso fino a sei giorni: non è una riapertura da annunciare. */
export const LONG_CLOSURE_DAYS = 8;

export function subscriberId(endpoint: string): string {
  return createHash("sha256").update(endpoint).digest("hex");
}

export type Subscribed = "salvato" | "rifiutato" | "completo";

/** Un nuovo indirizzo entra solo se riceve davvero la notifica di prova: gli inventati restano fuori. */
export async function subscribe(store: Store<Archive>, send: Send, request: PushRequest): Promise<Subscribed> {
  const id = subscriberId(request.endpoint);
  const { content } = await store.read();
  const known = content.subscribers[id]?.keys.auth === request.keys.auth;
  if (!known) {
    if (Object.keys(content.subscribers).length >= MAX_SUBSCRIBERS) {
      return "completo";
    }
    if ((await send(request, welcome(request))) !== "consegnato") {
      return "rifiutato";
    }
  }
  await change(store, ({ subscribers }) => {
    if (subscribers[id] && JSON.stringify(subscribers[id]) === JSON.stringify(request)) {
      return false;
    }
    subscribers[id] = request;
    return true;
  });
  return "salvato";
}

async function remove(store: Store<Archive>, ids: readonly string[]): Promise<void> {
  await change(store, ({ subscribers }) => {
    const present = ids.filter((id) => id in subscribers);
    for (const id of present) {
      delete subscribers[id];
    }
    return present.length > 0;
  });
}

export async function unsubscribe(store: Store<Archive>, endpoint: string): Promise<void> {
  await remove(store, [subscriberId(endpoint)]);
}

export interface Report {
  consegnati: number;
  spariti: number;
  errori: number;
}

/** Spedisce a ognuno il suo messaggio e cancella chi ha revocato il permesso. */
async function deliver(store: Store<Archive>, send: Send, recipients: [string, PushRequest][], messageFor: (to: PushRequest) => PushMessage | null): Promise<Report> {
  const queue = recipients.flatMap(([id, to]) => {
    const message = messageFor(to);
    return (message && [{ id, to, message }]) ?? [];
  });
  const report: Report = { consegnati: 0, spariti: 0, errori: 0 };
  const gone: string[] = [];
  for (let i = 0; i < queue.length; i += SENT_TOGETHER) {
    const batch = queue.slice(i, i + SENT_TOGETHER);
    const outcomes = await Promise.all(batch.map(({ to, message }) => send(to, message)));
    report.consegnati += outcomes.filter((outcome) => outcome === "consegnato").length;
    report.errori += outcomes.filter((outcome) => outcome === "errore").length;
    gone.push(...batch.filter((_, n) => outcomes[n] === "sparito").map(({ id }) => id));
  }
  report.spariti = gone.length;
  if (gone.length > 0) {
    await remove(store, gone);
  }
  return report;
}

/** Ogni soglia ha la sua memoria. Quella di partenza tiene il nome che aveva quando era l'unica. */
function alertMark(slug: string, cm: number): string {
  if (cm === ALERT_CM) {
    return slug;
  }
  return `${slug} ${cm}`;
}

/** Avvisa solo delle nevicate nuove. Le segna prima di spedire: se il controllo riparte, nessuno riceve due volte. */
export async function notifySnow(store: Store<Archive>, send: Send, data: MeteoData, today: string): Promise<Report> {
  const slugs = resorts.map(({ slug }) => slug);
  const alerting = THRESHOLDS.flatMap((cm) => snowAlerts(slugs, data, today, cm).map(({ slug }) => alertMark(slug, cm)));
  // Si decide alla prima lettura: se una scrittura passa ma la risposta si perde, la rilettura direbbe che non c'è nulla di nuovo.
  let decided = false;
  let fresh: string[] = [];
  let recipients: [string, PushRequest][] = [];
  await change(store, ({ subscribers, lastAlert }) => {
    if (!decided) {
      fresh = alerting.filter((mark) => !lastAlert[mark] || daysBetween(lastAlert[mark], today) > QUIET_DAYS);
      decided = true;
    }
    recipients = Object.entries(subscribers);
    // Una nevicata che nessuno seguiva non è stata annunciata a nessuno: chi si iscrive domani deve saperla.
    const followed = new Set(recipients.flatMap(([, to]) => to.slugs.map((slug) => alertMark(slug, to.cm ?? ALERT_CM))));
    const updated = alerting.filter((mark) => followed.has(mark) && lastAlert[mark] !== today);
    for (const mark of updated) {
      lastAlert[mark] = today;
    }
    return updated.length > 0;
  });
  return deliver(store, send, recipients, ({ slugs: wanted, cm = ALERT_CM }) => snowMessage(wanted.filter((slug) => fresh.includes(alertMark(slug, cm))), data, today, cm));
}

/** Avvisa quando un comprensorio torna ad aprire dopo una chiusura lunga. Una lettura mancata non dice nulla e non cambia nulla. */
export async function notifyOpenings(store: Store<Archive>, send: Send, { resorts: read }: OpeningsData, today: string): Promise<Report> {
  // Come per la neve, si decide alla prima lettura.
  let decided = false;
  let opened: string[] = [];
  let recipients: [string, PushRequest][] = [];
  await change(store, (archive) => {
    const closedSince = (archive.closedSince ??= {});
    recipients = Object.entries(archive.subscribers);
    const known = Object.entries(read).flatMap(([slug, opening]) => (opening && [{ slug, running: isRunning(opening), since: closedSince[slug] }]) ?? []);
    if (!decided) {
      opened = known.filter(({ running, since }) => running && since && daysBetween(since, today) >= LONG_CLOSURE_DAYS).map(({ slug }) => slug);
      decided = true;
    }
    const changed = known.filter(({ running, since }) => running === Boolean(since));
    for (const { slug, running } of changed) {
      if (running) {
        delete closedSince[slug];
      } else {
        closedSince[slug] = today;
      }
    }
    return changed.length > 0;
  });
  return deliver(store, send, recipients, ({ slugs, opening }) => {
    if (!opening) {
      return null;
    }
    return openingMessage(slugs.filter((slug) => opened.includes(slug)), read);
  });
}
