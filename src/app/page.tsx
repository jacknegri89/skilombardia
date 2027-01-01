import type { Metadata } from "next";
import { HomeExperience } from "@/experience/map/HomeExperience";
import { resorts } from "@/data/resorts";
import photos from "@/data/photos.json";
import type { PhotoMap } from "@/data/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const photoMap = photos as PhotoMap;

export default function HomePage() {
  const covers = Object.fromEntries(resorts.map(({ slug }) => [slug, photoMap[slug]?.[0] ?? null]));
  return <HomeExperience covers={covers} />;
}
