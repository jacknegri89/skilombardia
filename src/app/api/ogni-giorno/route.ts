import { todayInItaly } from "@/lib/snow";
import { archive } from "@/server/avvisi/archive";
import { sendPush } from "@/server/avvisi/send";
import { notifyOpenings } from "@/server/avvisi/service";
import { loadOpenings } from "@/server/openings";
import { isScheduled, refuse } from "@/server/request";
import { forgetPast } from "@/server/uscite/archive";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** A metà mattina gli impianti girano: prima e dopo, chi pubblica lo stato del momento risulterebbe chiuso. */
export async function GET(request: Request) {
  if (!isScheduled(request)) {
    return refuse("Non autorizzato", 401);
  }
  const today = todayInItaly();
  // Due lavori indipendenti: se uno fallisce, l'altro si fa lo stesso.
  const [openings, forgotten] = await Promise.allSettled([
    loadOpenings({ fresh: true }).then((data) => notifyOpenings(archive, sendPush, data, today)),
    forgetPast(today),
  ]);
  const failures = [openings, forgotten].flatMap((job) => {
    if (job.status === "rejected") {
      return [job.reason as unknown];
    }
    return [];
  });
  for (const reason of failures) {
    console.error("Lavoro giornaliero non riuscito", reason);
  }
  if (openings.status === "rejected" || forgotten.status === "rejected") {
    return refuse("Lavoro non riuscito del tutto", 502);
  }
  const report = { aperture: openings.value, uscitePassate: forgotten.value };
  console.log("Lavoro giornaliero", report);
  return Response.json(report);
}
