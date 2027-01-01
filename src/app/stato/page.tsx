import type { Metadata } from "next";
import { Operators } from "@/components/operators/Operators";
import { Footer } from "@/components/shell/Footer";

export const metadata: Metadata = {
  title: "Stato delle letture",
  description: "Quali gestori SkiLombardia riesce a leggere adesso per dire quanti impianti e piste sono aperti.",
  // Serve a chi cura il sito: non è una pagina da trovare con una ricerca.
  robots: { index: false, follow: true },
};

export default function StatusPage() {
  return (
    <>
      <Operators />
      <Footer />
    </>
  );
}
