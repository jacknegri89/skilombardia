import type { Metadata } from "next";

function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:9000";
}

/** Indirizzo pubblico, usato da canonical, sitemap e anteprime dei link. */
export const SITE_URL = siteUrl();

interface ShareCard {
  title: string;
  description: string;
  path: string;
  /** Nome del file in public/share, senza estensione. */
  image: string;
  alt: string;
}

/** Next sostituisce per intero openGraph e twitter della pagina superiore: qui ci sono tutti i campi. */
export function shareMetadata({ title, description, path, image, alt }: ShareCard): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  const images = [{ url: `/share/${image}.jpg`, width: 1200, height: 630, type: "image/jpeg", alt }];
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "it_IT", siteName: "SkiLombardia", title, description, url: path, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
