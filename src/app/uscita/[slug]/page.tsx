import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Invitation } from "@/components/outing/Invitation";
import { Footer } from "@/components/shell/Footer";
import photos from "@/data/photos.json";
import { getResort, resorts } from "@/data/resorts";
import type { PhotoMap } from "@/data/types";
import { shareMetadata } from "@/lib/site";

const photoMap = photos as PhotoMap;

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
  if (!resort) {
    return {};
  }
  const description = "Apri l'invito: giorno, ritrovo, meteo e prezzo dello skipass.";
  return {
    title: `Si va a sciare a ${resort.short}`,
    description,
    ...shareMetadata({ title: `Si va a sciare a ${resort.short}`, description, path: `/uscita/${slug}`, image: slug, alt: photoMap[slug]?.[0]?.alt ?? resort.name }),
    // È un invito fra persone: non deve comparire nelle ricerche.
    robots: { index: false, follow: true },
  };
}

export default async function InvitationPage({ params }: PageProps) {
  const { slug } = await params;
  const resort = getResort(slug);
  if (!resort) {
    notFound();
  }
  return (
    <>
      <Invitation resort={resort} photo={photoMap[slug]?.[0] ?? null} />
      <Footer />
    </>
  );
}
