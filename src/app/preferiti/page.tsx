import type { Metadata } from "next";
import { Favourites } from "@/components/favourites/Favourites";
import { Footer } from "@/components/shell/Footer";
import photos from "@/data/photos.json";
import type { PhotoMap } from "@/data/types";
import { SOURCES } from "@/server/openings/sources";

const covers = Object.fromEntries(Object.entries(photos as PhotoMap).flatMap(([slug, [first]]) => (first && [[slug, first.src]]) || []));

const publishers = Object.keys(SOURCES);

export const metadata: Metadata = {
  title: "I tuoi preferiti",
  description: "I comprensori che segui, con neve, meteo e prezzo dello skipass di oggi. L'elenco resta in questo browser.",
  // Cambia da persona a persona: non è una pagina da trovare con una ricerca.
  robots: { index: false, follow: true },
};

export default function FavouritesPage() {
  return (
    <>
      <Favourites covers={covers} publishers={publishers} />
      <Footer />
    </>
  );
}
