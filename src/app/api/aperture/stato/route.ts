import type { OpeningsData } from "@/lib/openings";
import { loadOpenings } from "@/server/openings";

export const dynamic = "force-dynamic";

const KEEP_MS = 60_000;
let last: { at: number; data: Promise<OpeningsData> } | null = null;

/** Per un servizio di controllo esterno: 200 se tutti i gestori si leggono, 503 se qualcuno non si legge. */
export async function GET() {
  if (!last || Date.now() - last.at > KEEP_MS) {
    last = { at: Date.now(), data: loadOpenings() };
  }
  const { updated, resorts, problems } = await last.data;
  const broken = Object.keys(problems).length;
  let status = 200;
  if (broken > 0) {
    status = 503;
  }
  return Response.json({ updated, operators: Object.keys(resorts).length, broken, problems }, { status, headers: { "cache-control": "no-store" } });
}
