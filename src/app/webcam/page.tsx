import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { WebcamWall } from "@/components/webcams/WebcamWall";
import { shareMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Webcam delle piste da sci in Lombardia",
  description: "Le webcam dei comprensori sciistici della Lombardia in una pagina sola, da Livigno a Piani di Bobbio, con neve e temperatura di adesso.",
  ...shareMetadata({
    title: "Tutte le webcam delle piste",
    description: "I comprensori lombardi dal vivo, in una pagina sola.",
    path: "/webcam",
    image: "webcam",
    alt: "Mappa 3D della Lombardia con il titolo Tutte le webcam",
  }),
};

export default function WebcamPage() {
  return (
    <>
      <WebcamWall />
      <Footer />
    </>
  );
}
