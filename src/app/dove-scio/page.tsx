import type { Metadata } from "next";
import { Finder } from "@/components/finder/Finder";
import { Footer } from "@/components/shell/Footer";
import photos from "@/data/photos.json";
import type { PhotoMap } from "@/data/types";
import { shareMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Dove scio oggi? Trova il comprensorio adatto",
  description: "Scegli da dove parti, il giorno, il livello e quanto vuoi spendere: i comprensori della Lombardia ordinati per neve, meteo, distanza e prezzo dello skipass.",
  ...shareMetadata({
    title: "Dove scio oggi?",
    description: "Scegli partenza, giorno, livello e budget: ecco i comprensori lombardi più adatti.",
    path: "/dove-scio",
    image: "dove-scio",
    alt: "Mappa 3D della Lombardia con il titolo Dove scio oggi?",
  }),
};

const covers = Object.fromEntries(Object.entries(photos as PhotoMap).flatMap(([slug, [first]]) => (first && [[slug, { src: first.src, alt: first.alt }]]) || []));

export default function FinderPage() {
  return (
    <>
      <Finder covers={covers} />
      <Footer />
    </>
  );
}
