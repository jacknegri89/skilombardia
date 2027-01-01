import type { Metadata } from "next";
import { Fragment } from "react";
import { Footer } from "@/components/shell/Footer";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import styles from "@/components/ui/Document.module.css";
import photos from "@/data/photos.json";
import { resorts, SEASON } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import { getModel } from "@/data/satellite";
import type { PhotoMap, ResortPhoto } from "@/data/types";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Fonti e crediti",
  description: "Da dove arrivano i dati, i rilievi e le fotografie di SkiLombardia.",
  alternates: { canonical: "/crediti" },
};

const photoMap = photos as PhotoMap;

/** Anni di ripresa delle foto: la licenza Copernicus chiede di indicarli. */
const photoYears = [...new Set(resorts.flatMap(({ slug }) => [getModel(slug).now, getModel(slug).before]).map(({ date }) => date.slice(0, 4)))].toSorted().join("-");

const SOURCES = [
  { name: "skiresort.it", url: "https://www.skiresort.it", text: "Chilometri di pista, impianti e quote dei comprensori della Lombardia." },
  { name: "panoramamontagna.com", url: "https://panoramamontagna.com/sci/regioni/lombardia", text: `Date di apertura annunciate per la stagione ${SEASON}, rilette ogni giorno.` },
  { name: "AWS Terrain Tiles (Mapzen)", url: "https://registry.opendata.aws/terrain-tiles/", text: "Altimetria usata per la mappa 3D, i modelli delle montagne e i profili sulle spille. Il rilievo europeo è prodotto con dati e informazioni Copernicus finanziati dall'Unione europea, strati EU-DEM; SRTM e GMTED2010 per gentile concessione dello U.S. Geological Survey." },
  { name: "Copernicus Sentinel-2", url: "https://registry.opendata.aws/sentinel-2-l2a-cogs/", text: `Contiene dati Copernicus Sentinel modificati (${photoYears}): la foto dal satellite stesa sui modelli 3D e sulla mappa. La data di ripresa è scritta in ogni scheda.` },
  { name: "ESA WorldCover 2021", url: "https://registry.opendata.aws/esa-worldcover-vito/", text: "Dove crescono i boschi nei modelli 3D, licenza CC BY 4.0. © ESA WorldCover project, contiene dati Copernicus Sentinel modificati (2021) elaborati dal consorzio ESA WorldCover. Posizione, altezza e specie dei singoli alberi sono indicative." },
  { name: "Open-Meteo", url: "https://open-meteo.com/", text: "Meteo e altezza della neve, licenza CC BY 4.0, elaborati per comprensorio. La neve è una stima del modello alla quota indicata, non una misura del gestore." },
  { name: "EAWS e avalanche.report", url: "https://avalanche.report/", text: "Grado di pericolo valanghe per zona. Prima di uscire dalle piste leggi il bollettino completo." },
  { name: "Siti dei gestori", url: "/comprensori", text: "Piste e impianti aperti oggi: li legge il sito, ogni venti minuti circa, dalle pagine di chi li pubblica. Ogni scheda riporta l'ora e il collegamento alla pagina originale, che fa fede." },
  { name: "Stato delle letture", url: "/stato", text: "Quali gestori il sito riesce a leggere adesso e quali no." },
  { name: "OSRM e OpenStreetMap", url: "https://www.openstreetmap.org/copyright", text: "Tempi di guida di “Dove scio?”, calcolati con OSRM sui dati dei collaboratori di OpenStreetMap (licenza ODbL): senza traffico e senza i valichi chiusi d'inverno." },
  { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright", text: "Tracciati di piste e impianti sulla mappa 3D, © collaboratori di OpenStreetMap, licenza ODbL: semplificati e riletti ogni mese. Mostrano dove passano, non se oggi sono aperti." },
  { name: "Case e impianti in 3D", url: "https://www.openstreetmap.org/copyright", text: "Posizione e sagoma degli edifici, piloni e linee degli impianti, © collaboratori di OpenStreetMap, licenza ODbL: riletti ogni mese e semplificati. Altezze mancanti, tetti, colori, luci notturne, piloni non segnati e movimento delle cabine sono indicativi; sulla mappa le case sono ingrandite e diradate." },
  { name: "openpolis geojson-italy (ISTAT)", url: "https://github.com/openpolis/geojson-italy", text: "Confini della regione e delle province." },
];

const FONTS = [
  { name: "Anybody", license: "/fonts/anybody-LICENSE.txt" },
  { name: "Hanken Grotesk", license: "/fonts/hanken-grotesk-LICENSE.txt" },
  { name: "Molle", license: "/fonts/molle-LICENSE.txt" },
];

const credited = resorts.map(({ slug, name }) => ({ slug, name, items: photoMap[slug] ?? [] })).filter(({ items }) => items.length > 0);

const priceSources = resorts.flatMap(({ slug, name }) => {
  const { pricesSource: url, checked } = getSkipass(slug);
  if (!url || !checked) {
    return [];
  }
  return [{ slug, name, url, checked }];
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
          SkiLombardia è un sito indipendente, non collegato ai gestori degli impianti. Quasi tutti i prezzi e le date si rileggono da soli ogni giorno, ma possono essere in ritardo o sbagliati: prima di partire verifica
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
          I prezzi vengono dai listini pubblicati dai gestori. Accanto a ogni fonte c&apos;è il giorno di una lettura riuscita, aggiornato ogni settimana o appena un prezzo cambia: dove la vendita online cambia prezzo ogni giorno vale quello mostrato alla cassa. Per
          Conca dell&apos;Alben la fonte è un portale locale. SkiLombardia non vende biglietti e non riceve commissioni.
        </p>
        <dl className={styles.sources}>
          {priceSources.map(({ slug, name, url, checked }) => (
            <div key={slug} className={styles.source}>
              <dt>
                <a href={url}>{name}</a>
              </dt>
              <dd>{new URL(url).hostname}, letto il {formatDate(checked)}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>Le webcam appartengono ai gestori: ogni immagine arriva direttamente dal loro server e porta alla loro pagina.</p>
        <p className={styles.note}>Il tracciato delle discese 3D è ricavato dal rilievo e non corrisponde a una pista reale: non usarlo per orientarti in montagna.</p>

        <h2 className={cx("display", styles.heading)}>Caratteri</h2>
        <p className={styles.note}>
          Testi e titoli usano tre caratteri con licenza SIL Open Font: {FONTS.map(({ name, license }, i) => <Fragment key={name}>{i > 0 && ", "}<a href={license}>{name}</a></Fragment>)}.
        </p>

        <h2 className={cx("display", styles.heading)}>Regole del sito</h2>
        <p className={styles.note}>
          Che cosa succede ai tuoi dati è scritto in <TransitionLink href="/privacy">Privacy</TransitionLink>, le condizioni d&apos;uso e come chiedere una rimozione nelle <TransitionLink href="/note-legali">note legali</TransitionLink>.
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
