import { loadMeteo } from "@/server/meteo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await loadMeteo(), { headers: { "cache-control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600" } });
  } catch (error) {
    console.error("Meteo non disponibile", error);
    return Response.json({ error: "Meteo non disponibile" }, { status: 502 });
  }
}
