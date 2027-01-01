import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { SITE_URL } from "@/lib/site";
import type { Send } from "./service";

const TIMEOUT_MS = 8000;
/** Un avviso consegnato il giorno dopo non serve più. */
const KEEP_SECONDS = 12 * 3600;

export function pushKeys(): { publicKey: string; privateKey: string } | null {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (!publicKey || !privateKey) {
    return null;
  }
  return { publicKey, privateKey };
}

export const sendPush: Send = async ({ endpoint, keys }, message) => {
  const vapid = pushKeys();
  if (!vapid) {
    throw new Error("Chiavi degli avvisi mancanti");
  }
  try {
    await sendNotification({ endpoint, keys }, JSON.stringify(message), {
      vapidDetails: { subject: SITE_URL, ...vapid },
      TTL: KEEP_SECONDS,
      timeout: TIMEOUT_MS,
      topic: message.tag,
    });
    return "consegnato";
  } catch (error) {
    if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
      return "sparito";
    }
    // L'indirizzo identifica un telefono: nei registri va solo il motivo.
    console.error("Avviso non consegnato", error instanceof WebPushError && error.statusCode);
    return "errore";
  }
};
