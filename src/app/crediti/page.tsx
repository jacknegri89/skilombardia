import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { cx } from "@/components/ui/cx";
import photos from "@/data/photos.json";
import { resorts } from "@/data/resorts";
import { getSkipass, SKIPASS_CHECKED } from "@/data/skipass";
import type { PhotoMap, ResortPhoto } from "@/data/types";
import { formatDate } from "@/lib/format";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Fonti e crediti",
  description: "Da dove arrivano i dati, i rilievi e le fotografie di SkiLombardia.",
  alternates: { canonical: "/crediti" },
};

const photoMap = photos as PhotoMap;

const SOURCES = [
  { name: "skiresort.it", url: "https://www.skiresort.it", text: "Chilometri di pista, impianti e quote dei comprensori della Lombardia." },
  { name: "panoramamontagna.com", url: "https://www.panoramamontagna.com/sci/regioni/lombardia", text: "Date di apertura annunciate per la stagione 2026/27." },
  { name: "AWS Terrain Tiles (Mapzen)", url: "https://registry.opendata.aws/terrain-tiles/", text: "Altimetria usata per la mappa 3D, i modelli delle montagne e i profili sulle spille." },
  { name: "Copernicus Sentinel-2", url: "https://registry.opendata.aws/sentinel-2-l2a-cogs/", text: "Contiene dati Copernicus Sentinel modificati (2026): la foto dal satellite stesa sui modelli 3D e sulla mappa. La data di ripresa è scritta in ogni scheda." },
  { name: "Open-Meteo", url: "https://open-meteo.com/", text: "Meteo e altezza della neve, licenza CC BY 4.0. La neve è una stima del modello alla quota indicata, non una misura del gestore." },
  { name: "EAWS e avalanche.report", url: "https://avalanche.report/", text: "Grado di pericolo valanghe per zona. Prima di uscire dalle piste leggi il bollettino completo." },
  { name: "Siti dei gestori", url: "/comprensori", text: "Piste e impianti aperti oggi: li legge il sito, ogni venti minuti circa, dalle pagine di chi li pubblica. Ogni scheda riporta l'ora e il collegamento alla pagina originale, che fa fede." },
  { name: "Stato delle letture", url: "/stato", text: "Quali gestori il sito riesce a leggere adesso e quali no." },
  { name: "OSRM e OpenStreetMap", url: "https://www.openstreetmap.org/copyright", text: "Tempi di guida di “Dove scio?”, calcolati una volta con OSRM sui dati dei collaboratori di OpenStreetMap (licenza ODbL): senza traffico e senza i valichi chiusi d'inverno." },
  { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright", text: "Tracciati di piste e impianti sulla mappa 3D, © collaboratori di OpenStreetMap, licenza ODbL: semplificati, raccolti il 31 dicembre 2026. Mostrano dove passano, non se oggi sono aperti." },
  { name: "openpolis geojson-italy (ISTAT)", url: "https://github.com/openpolis/geojson-italy", text: "Confini della regione e delle province." },
];

const credited = resorts.map(({ slug, name }) => ({ slug, name, items: photoMap[slug] ?? [] })).filter(({ items }) => items.length > 0);

const priceSources = resorts.flatMap(({ slug, name }) => {
  const url = getSkipass(slug).pricesSource;
  if (!url) {
    return [];
  }
  return [{ slug, name, url }];
});

function License({ photo }: { photo: ResortPhoto }) {
  if (!photo.licenseUrl) {
    return <>{photo.license}</>;
  }
  return <a href={photo.licenseUrl}>{photo.license}</a>;
}

export default function CreditsPage() {
  return (
    <>
      <div className={styles.page}>
        <h1 className={cx("display", styles.title)}>Crediti</h1>
        <p className={styles.notice}>
          SkiLombardia è un sito indipendente, non collegato ai gestori degli impianti. I dati sono stati raccolti il 31 dicembre 2026 e possono cambiare: prima di partire verifica
          aperture, quote e piste con il comprensorio.
        </p>

        <h2 className={cx("display", styles.heading)}>Dati e rilievi</h2>
        <dl className={styles.sources}>
          {SOURCES.map(({ name, url, text }) => (
            <div key={url} className={styles.source}>
              <dt>
                <a href={url}>{name}</a>
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <h2 className={cx("display", styles.heading)}>Skipass</h2>
        <p className={styles.note}>
          I prezzi vengono dai listini pubblicati dai gestori, letti il {formatDate(SKIPASS_CHECKED)}: dove la vendita online cambia prezzo ogni giorno vale quello mostrato alla cassa. Per
          Conca dell&apos;Alben la fonte è un portale locale. SkiLombardia non vende biglietti e non riceve commissioni.
        </p>
        <dl className={styles.sources}>
          {priceSources.map(({ slug, name, url }) => (
            <div key={slug} className={styles.source}>
              <dt>
                <a href={url}>{name}</a>
              </dt>
              <dd>{new URL(url).hostname}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>Le webcam appartengono ai gestori: ogni immagine arriva direttamente dal loro server e porta alla loro pagina.</p>
        <p className={styles.note}>Il tracciato delle discese 3D è ricavato dal rilievo e non corrisponde a una pista reale: non usarlo per orientarti in montagna.</p>

        <h2 className={cx("display", styles.heading)}>I tuoi dati</h2>
        <p className={styles.note}>
          Preferiti e spille restano nel tuo browser. Ora e ritrovo di un&apos;uscita stanno nel suo link e il sito non li riceve. Se rispondi «Ci sono» a un invito, un
          archivio privato su Vercel conserva il giorno e il nome che scrivi: lo legge chi ha il link, puoi toglierlo quando vuoi e si cancella il giorno dopo l&apos;uscita. Se accendi gli avvisi,
          lo stesso archivio conserva l&apos;indirizzo di notifica del browser, i comprensori che segui e le tue scelte, senza nome né email: li cancella quando li spegni o quando il browser revoca il permesso.
        </p>

        {credited.length > 0 && (
          <>
            <h2 className={cx("display", styles.heading)}>Fotografie</h2>
            <p className={styles.note}>Le immagini arrivano da Wikimedia Commons e sono state ridimensionate e convertite in WebP.</p>
            <div className={styles.photos}>
              {credited.map(({ slug, name, items }) => (
                <section key={slug} className={styles.resort}>
                  <h3>{name}</h3>
                  <ul>
                    {items.map((photo) => (
                      <li key={photo.src} className={styles.photo}>
                        <a href={photo.sourceUrl}>{photo.alt}</a>
                        <br />
                        {photo.author}, <License photo={photo} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
      <Footer />
    </>
  );
}
