import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { WhenToGo } from "@/components/when/WhenToGo";
import { shareMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Quando andare a sciare: il giorno migliore",
  description: "I prossimi giorni a confronto in ogni comprensorio della Lombardia: neve fresca, cielo e vento in quota, con il giorno migliore già scelto.",
  ...shareMetadata({
    title: "Quando vado a sciare?",
    description: "Neve, sole e vento dei prossimi giorni: ecco il giorno migliore, comprensorio per comprensorio.",
    path: "/quando",
    image: "quando",
    alt: "Mappa 3D della Lombardia con il titolo Quando vado?",
  }),
};

export default function WhenPage() {
  return (
    <>
      <WhenToGo />
      <Footer />
    </>
  );
}
