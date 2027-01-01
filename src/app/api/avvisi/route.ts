import { isPushEndpoint, parsePushRequest } from "@/lib/push";
import { archive } from "@/server/avvisi/archive";
import { pushKeys, sendPush } from "@/server/avvisi/send";
import { subscribe, unsubscribe, type Subscribed } from "@/server/avvisi/service";
import { createLimit } from "@/server/limit";
import { fromThisSite, readBody, refuse, visitorOf } from "@/server/request";

export const dynamic = "force-dynamic";

const STATUS: Record<Subscribed, number> = { salvato: 200, rifiutato: 422, completo: 503 };
const insisting = createLimit(20, 10 * 60_000);

function blocked(request: Request): Response | null {
  if (!fromThisSite(request)) {
    return refuse("Richiesta non valida", 403);
  }
  if (insisting(visitorOf(request))) {
    return refuse("Troppe richieste: riprova fra qualche minuto", 429);
  }
  return null;
}

/** Chiave pubblica con cui il browser riconosce chi manda gli avvisi. */
export function GET() {
  const keys = pushKeys();
  if (!keys) {
    return refuse("Avvisi non attivi", 503);
  }
  return Response.json({ key: keys.publicKey }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const stop = blocked(request);
  if (stop) {
    return stop;
  }
  const wanted = parsePushRequest(await readBody(request));
  if (!wanted) {
    return refuse("Iscrizione non valida", 400);
  }
  try {
    const outcome = await subscribe(archive, sendPush, wanted);
    return Response.json({ outcome }, { status: STATUS[outcome] });
  } catch (error) {
    console.error("Iscrizione agli avvisi non riuscita", error);
    return refuse("Iscrizione non riuscita", 502);
  }
}

export async function DELETE(request: Request) {
  const stop = blocked(request);
  if (stop) {
    return stop;
  }
  const { endpoint } = ((await readBody(request)) ?? {}) as { endpoint?: unknown };
  if (!isPushEndpoint(endpoint)) {
    return refuse("Iscrizione non valida", 400);
  }
  try {
    await unsubscribe(archive, endpoint);
    return Response.json({ outcome: "cancellato" });
  } catch (error) {
    console.error("Cancellazione degli avvisi non riuscita", error);
    return refuse("Cancellazione non riuscita", 502);
  }
}
