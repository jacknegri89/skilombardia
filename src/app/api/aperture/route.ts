import { loadOpenings } from "@/server/openings";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await loadOpenings(), { headers: { "cache-control": "public, max-age=300, s-maxage=600, stale-while-revalidate=600" } });
}
