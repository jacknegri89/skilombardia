import { isDate } from "./days";

/** Un'uscita sta tutta nel suo indirizzo, dopo il cancelletto: il browser non manda quella parte al sito. */
export interface Outing {
  date: string;
  /** "07:30", oppure vuoto. */
  time: string;
  /** Punto di ritrovo scritto da chi invita, oppure vuoto. */
  meeting: string;
  /** Codice casuale che riunisce le risposte «Ci sono»; vuoto negli inviti fatti prima che esistessero. */
  group: string;
}

/** Chi viene è l'unica cosa che passa dal sito: la leggono solo i telefoni che hanno il codice. */
export interface Group {
  date: string;
  group: string;
}

export interface Answer extends Group {
  /** Segreto di chi risponde, per potersi ritirare. */
  token: string;
  name: string;
}

export const MEETING_MAX = 80;
export const NAME_MAX = 30;
/** 16 byte casuali in base64url. */
const CODE = /^[\w-]{22}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Il testo arriva da un indirizzo che chiunque può scrivere: una riga sola e corta. */
function cleanLine(text: string, max: number): string {
  return text.replaceAll(/[\p{C}\s]+/gu, " ").trim().slice(0, max).trim();
}

export const cleanName = (text: string) => cleanLine(text, NAME_MAX);

/** Codice che nessuno può indovinare, per un gruppo o per chi risponde. */
export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Comincia con il giorno, così si ordina e si scade da sola. */
export const answerKey = ({ date, group }: Group) => `${date} ${group}`;

export function writeOuting({ date, time, meeting, group }: Outing): string {
  const params = new URLSearchParams({ giorno: date });
  if (time) {
    params.set("ora", time);
  }
  const clean = cleanLine(meeting, MEETING_MAX);
  if (clean) {
    params.set("ritrovo", clean);
  }
  if (group) {
    params.set("gruppo", group);
  }
  return `#${params}`;
}

/** Null se manca un giorno valido: senza quello non c'è un invito da mostrare. */
export function readOuting(hash: string): Outing | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const date = params.get("giorno") ?? "";
  if (!isDate(date)) {
    return null;
  }
  let time = params.get("ora") ?? "";
  if (!TIME.test(time)) {
    time = "";
  }
  let group = params.get("gruppo") ?? "";
  if (!CODE.test(group)) {
    group = "";
  }
  return { date, time, meeting: cleanLine(params.get("ritrovo") ?? "", MEETING_MAX), group };
}

const isCode = (value: unknown): value is string => typeof value === "string" && CODE.test(value);

/** Quello che arriva al server per leggere le risposte; null se non ha la forma attesa. */
export function readGroup(value: unknown): Group | null {
  const { date, group } = (value ?? {}) as Partial<Group>;
  if (typeof date !== "string" || !isDate(date) || !isCode(group)) {
    return null;
  }
  return { date, group };
}

/** Quello che arriva al server per rispondere o ritirarsi; il nome può mancare solo nel secondo caso. */
export function readAnswer(value: unknown): Answer | null {
  const wanted = readGroup(value);
  const { token, name = "" } = (value ?? {}) as Partial<Answer>;
  if (!wanted || !isCode(token) || typeof name !== "string") {
    return null;
  }
  return { ...wanted, token, name: cleanName(name) };
}
