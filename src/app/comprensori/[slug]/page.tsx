import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResortPage } from "@/components/resort/ResortPage";
import { resortContent } from "@/data/content";
import photos from "@/data/photos.json";
import terrains from "@/data/resort-terrain.json";
import { getNearby, getNeighbours, getResort, resorts } from "@/data/resorts";
import type { PhotoMap, ResortTerrain } from "@/data/types";
import { shareMetadata } from "@/lib/site";

const photoMap = photos as PhotoMap;
const terrainMap = terrains as unknown as Record<string, ResortTerrain>;

export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return resorts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resort = getResort(slug);
  const content = resortContent[slug];
  if (!resort || !content) {
    return {};
  }
  return {
    title: `${resort.name}: neve, meteo, skipass e webcam`,
    description: content.about[0],
    ...shareMetadata({
      title: `${resort.name}: neve, meteo e skipass`,
      description: content.about[0],
      path: `/comprensori/${slug}`,
      image: slug,
      alt: photoMap[slug]?.[0]?.alt ?? resort.name,
    }),
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const resort = getResort(slug);
  const neighbours = getNeighbours(slug);
  const content = resortContent[slug];
  const terrain = terrainMap[slug];
  if (!resort || !neighbours || !content || !terrain) {
    notFound();
  }
  return (
    <ResortPage
      key={slug}
      resort={resort}
      content={content}
      terrain={terrain}
      photos={photoMap[slug] ?? []}
      nearby={getNearby(slug).map((item) => ({ ...item, photo: photoMap[item.resort.slug]?.[0] ?? null }))}
      next={neighbours.next}
    />
  );
}
