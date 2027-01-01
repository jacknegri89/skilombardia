import "server-only";
import { BlobError, BlobPreconditionFailedError, BlobRequestAbortedError, get, put } from "@vercel/blob";
import type { Store } from "./store";

const TIMEOUT_MS = 4000;
const READS = 3;

/** Gli errori dell'archivio sono BlobError; tutto il resto è rete caduta o troppo lenta. */
const isNetwork = (error: unknown) => !(error instanceof BlobError) || error instanceof BlobRequestAbortedError;

/** File JSON in un archivio privato su Vercel Blob: nessun indirizzo pubblico lo apre. */
export function blobStore<T>(file: string, empty: () => T): Store<T> {
  return {
    async read() {
      for (let attempt = 1; ; attempt += 1) {
        try {
          const found = await get(file, { access: "private", useCache: false, abortSignal: AbortSignal.timeout(TIMEOUT_MS) });
          if (!found?.stream) {
            return { content: empty(), version: null };
          }
          return { content: (await new Response(found.stream).json()) as T, version: found.blob.etag };
        } catch (error) {
          if (attempt === READS || !isNetwork(error)) {
            throw error;
          }
        }
      }
    },
    async write(content, version) {
      const options = { access: "private", contentType: "application/json", abortSignal: AbortSignal.timeout(TIMEOUT_MS) } as const;
      try {
        if (version === null) {
          await put(file, JSON.stringify(content), { ...options, allowOverwrite: false });
        } else {
          await put(file, JSON.stringify(content), { ...options, allowOverwrite: true, ifMatch: version });
        }
        return true;
      } catch (error) {
        const taken = version === null && error instanceof BlobError && error.message.includes("already exists");
        // Con la rete caduta non si sa se la scrittura è passata: chi chiama rilegge e, se serve, riprova.
        if (error instanceof BlobPreconditionFailedError || taken || isNetwork(error)) {
          return false;
        }
        throw error;
      }
    },
  };
}
