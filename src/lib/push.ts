import { getResort } from "@/data/resorts";
import type { MeteoData } from "./meteo";
import { openText, type OpeningsData } from "./openings";
import { ALERT_CM, alertText, snowAlerts, THRESHOLDS, type Threshold } from "./snow";

/** Quello che una persona chiede di sapere. Soglia e aperture mancano nelle iscrizioni fatte prima che si potessero scegliere. */
export interface PushWish {
  /** Comprensori da seguire. */
  slugs: string[];
  cm?: Threshold;
  /** Vero per sapere anche quando un comprensorio riapre. */
  opening?: boolean;
}

/** Quello che il browser consegna quando si accendono gli avvisi. */
export interface PushRequest extends PushWish {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushMessage {
  title: string;
  body: string;
  /** Pagina da aprire, dalla radice del sito. */
  url: string;
  /** Una notifica prende il posto di quella con lo stesso nome. */
  tag: "neve" | "aperture";
}

const MAX_ENDPOINT = 1024;
/** Solo i servizi dei browser: il sito scrive a questi indirizzi, quindi nessun altro deve poterli scegliere. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
/** 65 byte la chiave pubblica, 16 il segreto. */
const PUBLIC_KEY = /^[\w-]{87}=?$/;
const SECRET = /^[\w-]{22}(==)?$/;

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > MAX_ENDPOINT || !URL.canParse(value)) {
    return false;
  }
  const { protocol, hostname, port, username, password } = new URL(value);
  return protocol === "https:" && port === "" && username === "" && password === "" && PUSH_HOSTS.some((host) => host.test(hostname));
}

/** Null se manca qualcosa o se non ha la forma attesa. */
export function parsePushRequest(value: unknown): PushRequest | null {
  const { endpoint, keys, slugs, cm, opening } = (value ?? {}) as Partial<PushRequest>;
  if (!isPushEndpoint(endpoint) || !Array.isArray(slugs)) {
    return null;
  }
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string" || !PUBLIC_KEY.test(p256dh) || !SECRET.test(auth)) {
    return null;
  }
  const known = slugs.filter((slug) => typeof slug === "string" && getResort(slug) !== undefined);
  return { endpoint, keys: { p256dh, auth }, slugs: [...new Set(known)].toSorted(), cm: THRESHOLDS.find((item) => item === cm) ?? ALERT_CM, opening: opening === true };
}

export function welcome({ cm = ALERT_CM, opening }: PushWish): PushMessage {
  let body = `Ti scrivo quando su un preferito sono previsti almeno ${cm} cm`;
  if (opening) {
    body += " e quando uno riapre";
  }
  return { title: "Avvisi accesi", body: `${body}.`, url: "/preferiti", tag: "neve" };
}

const nameOf = (slug: string) => getResort(slug)?.short ?? slug;

/** Un messaggio solo per tutti i comprensori seguiti; null se nessuno di questi è una novità. */
export function snowMessage(slugs: readonly string[], data: MeteoData, today: string, from: Threshold): PushMessage | null {
  const alerts = snowAlerts(slugs, data, today, from);
  const [first, ...others] = alerts;
  if (!first) {
    return null;
  }
  if (others.length === 0) {
    return { title: `Neve a ${nameOf(first.slug)}`, body: alertText(first), url: `/comprensori/${first.slug}`, tag: "neve" };
  }
  return { title: `Neve su ${alerts.length} preferiti`, body: alerts.map((alert) => `${nameOf(alert.slug)}: ${alertText(alert)}`).join("\n"), url: "/preferiti", tag: "neve" };
}

/** Un messaggio solo per tutti i comprensori che hanno riaperto; null se non ce n'è. */
export function openingMessage(slugs: readonly string[], read: OpeningsData["resorts"]): PushMessage | null {
  const opened = slugs.flatMap((slug) => {
    const opening = read[slug];
    return (opening && [{ slug, text: openText(opening) }]) ?? [];
  });
  const [first, ...others] = opened;
  if (!first) {
    return null;
  }
  if (others.length === 0) {
    return { title: `Si scia a ${nameOf(first.slug)}`, body: `Ha riaperto: ${first.text}`, url: `/comprensori/${first.slug}`, tag: "aperture" };
  }
  return { title: `Hanno riaperto ${opened.length} preferiti`, body: opened.map(({ slug, text }) => `${nameOf(slug)}: ${text}`).join("\n"), url: "/preferiti", tag: "aperture" };
}
