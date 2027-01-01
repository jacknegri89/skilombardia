import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { cx } from "@/components/ui/cx";
import { ResortTable } from "@/components/ui/ResortTable";
import { PROVINCE_NAMES, resorts, SEASON } from "@/data/resorts";
import { shareMetadata } from "@/lib/site";
import styles from "./page.module.css";

const provinceCount = new Set(resorts.map(({ province }) => province)).size;

export const metadata: Metadata = {
  title: "Tutti i comprensori: neve, skipass, piste e quote",
  description: `I ${resorts.length} comprensori sciistici della Lombardia a confronto: neve in quota, prezzo dello skipass, chilometri di pista, quote e aperture ${SEASON} in ${provinceCount} province, da ${PROVINCE_NAMES.SO} a ${PROVINCE_NAMES.PV}.`,
  ...shareMetadata({
    title: "Tutti i comprensori a confronto",
    description: "Neve, prezzo dello skipass, piste e quote dei comprensori lombardi in un solo elenco.",
    path: "/comprensori",
    image: "comprensori",
    alt: "Mappa 3D della Lombardia con il titolo Tutti a confronto",
  }),
};

export default function ResortsPage() {
  return (
    <>
      <div className={styles.page}>
        <h1 className={cx("display", styles.title)}>Comprensori</h1>
        <p className={styles.intro}>
          I {resorts.length} comprensori della Lombardia in {provinceCount} province. La neve è stimata dal modello meteo, il prezzo è il giornaliero adulto dei giorni di festa: toccalo per andare alla cassa del gestore. Spunta fino a tre righe per confrontarle.
        </p>
        <ResortTable />
      </div>
      <Footer />
    </>
  );
}
