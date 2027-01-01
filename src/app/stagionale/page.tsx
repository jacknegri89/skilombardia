import type { Metadata } from "next";
import { SeasonPass } from "@/components/season/SeasonPass";
import { Footer } from "@/components/shell/Footer";
import { shareMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Skipass stagionale: quando conviene in Lombardia",
  description: "Dici quante volte scii e vedi da quale giornata si ripaga lo skipass stagionale nei comprensori lombardi che ne pubblicano il prezzo.",
  ...shareMetadata({
    title: "Conviene lo stagionale?",
    description: "Dici quante volte scii: ecco da quale giornata in poi si ripaga.",
    path: "/stagionale",
    image: "stagionale",
    alt: "Mappa 3D della Lombardia con il titolo Conviene lo stagionale?",
  }),
};

export default function SeasonPage() {
  return (
    <>
      <SeasonPass />
      <Footer />
    </>
  );
}
