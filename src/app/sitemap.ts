import type { MetadataRoute } from "next";
import { resorts } from "@/data/resorts";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/dove-scio", "/comprensori", "/quando", "/webcam", "/uscita", "/stagionale", "/crediti", "/privacy", "/note-legali", ...resorts.map(({ slug }) => `/comprensori/${slug}`)];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
