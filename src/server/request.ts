import { createHash, timingSafeEqual } from "node:crypto";

const MAX_BODY = 4096;

export const refuse = (error: string, status: number) => Response.json({ error }, { status });

/** Solo le pagine di questo sito possono mandare dati, e solo in JSON. */
export function fromThisSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const sameHost = origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
  return sameHost && request.headers.get("content-type")?.startsWith("application/json") === true;
}

export function visitorOf(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
}

/** Null se il testo è troppo lungo o non è JSON. */
export async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Vero per le chiamate a orario di Vercel (vedi vercel.json). */
export function isScheduled(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}
