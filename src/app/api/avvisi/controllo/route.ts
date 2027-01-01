import { todayInItaly } from "@/lib/snow";
import { archive } from "@/server/avvisi/archive";
import { sendPush } from "@/server/avvisi/send";
import { notifySnow } from "@/server/avvisi/service";
import { loadMeteo } from "@/server/meteo";
import { isScheduled, refuse } from "@/server/request";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Lo chiama Vercel agli orari scritti in vercel.json. */
export async function GET(request: Request) {
  if (!isScheduled(request)) {
    return refuse("Non autorizzato", 401);
  }
  try {
    const report = await notifySnow(archive, sendPush, await loadMeteo({ fresh: true }), todayInItaly());
    console.log("Avvisi neve", report);
    return Response.json(report);
  } catch (error) {
    console.error("Controllo neve non riuscito", error);
    return refuse("Controllo non riuscito", 502);
  }
}
