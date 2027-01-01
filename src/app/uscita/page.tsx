import type { Metadata } from "next";
import { OutingForm } from "@/components/outing/OutingForm";
import { Footer } from "@/components/shell/Footer";
import { shareMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Organizza un'uscita sugli sci con gli amici",
  description: "Scegli comprensorio, giorno e ritrovo: ottieni un link da mandare al gruppo, con meteo e prezzo dello skipass, senza registrazione.",
  ...shareMetadata({
    title: "Organizza un'uscita sugli sci",
    description: "Un link con posto, giorno, ritrovo, meteo e prezzo da mandare agli amici.",
    path: "/uscita",
    image: "uscita",
    alt: "Mappa 3D della Lombardia con il titolo Si va a sciare",
  }),
};

export default function OutingFormPage() {
  return (
    <>
      <OutingForm />
      <Footer />
    </>
  );
}
