import "server-only";
import { del, list } from "@vercel/blob";
import { blobStore } from "@/server/blobStore";
import { guestsFile, pastFiles, type Guests } from "./service";

const TIMEOUT_MS = 15_000;

export const guestsOf = (date: string, group: string) => blobStore<Guests>(guestsFile(date, group), () => ({}));

/** Cancella i nomi delle uscite già passate. Una pagina d'elenco al giorno basta: il resto passa al giorno dopo. */
export async function forgetPast(today: string): Promise<number> {
  const { blobs } = await list({ prefix: "uscite/", abortSignal: AbortSignal.timeout(TIMEOUT_MS) });
  const past = pastFiles(blobs.map(({ pathname }) => pathname), today);
  if (past.length > 0) {
    await del(past, { abortSignal: AbortSignal.timeout(TIMEOUT_MS) });
  }
  return past.length;
}
