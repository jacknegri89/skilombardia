import Image from "next/image";
import { PROVINCE_NAMES } from "@/data/resorts";
import { formatNumber } from "@/lib/format";
import { Forecast, Now, NowLine } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { widestWord } from "../../shared/fit";
import { cssVars } from "../../shared/theme";
import { difficulties } from "../../shared/facts";
import { PageMotion } from "../PageMotion";
import type { LayoutProps } from "../types";
import { FlightHero } from "../vetta/FlightHero";
import styles from "./Gara.module.css";

function Digits({ value, decimals = 0 }: { value: number; decimals?: number }) {
  return <span data-m="digits" data-value={value} data-decimals={decimals}>{formatNumber(value)}</span>;
}

/** Notturna di Coppa: tabellone dei tempi, intermedi e numeri che corrono. */
export function Gara({ resort, content, photos, model, run, skipass, palette }: LayoutProps) {
  const slopes = difficulties(resort);
  const [cover] = photos;
  const second = photos[1] ?? cover;
  const chapters = [
    { key: "manifesto", node: <p className={`display ${styles.manifesto}`} style={cssVars({ "--parola": widestWord(content.manifesto) })}>{content.manifesto}</p> },
    {
      key: "tabellone",
      node: (
        <table className={styles.board}>
          <caption className="display">Intermedi</caption>
          <thead><tr><th scope="col">Rilevamento</th><th scope="col">Distanza</th><th scope="col">Quota</th></tr></thead>
          <tbody>
            <tr><th scope="row">Partenza</th><td>0 km</td><td>{formatNumber(run.top)} m</td></tr>
            {run.splits.map(({ km, elevation }, i) => (
              <tr key={km}><th scope="row">{splitName(i, run.splits.length)}</th><td>{formatNumber(km)} km</td><td>{formatNumber(elevation)} m</td></tr>
            ))}
          </tbody>
        </table>
      ),
    },
    { key: "zona", node: <div className={styles.note}><h2>{content.aboutTitle}</h2><p>{content.about[0]}</p></div> },
  ];

  return (
    <PageMotion layout="gara" className={styles.race}>
      <FlightHero
        slug={resort.slug}
        name={resort.name}
        look="notte"
        palette={palette}
        top={run.top}
        base={run.base}
        chapters={chapters}
        className={styles.night}
        title={
          <div className={styles.start}>
            <p className={styles.bib}><b className="display">{resort.lifts}</b>impianti</p>
            <h1 className={`display ${styles.name}`} style={cssVars({ "--lettere": Math.max(resort.short.length, 5) })}>
              <span className="sr-only">{resort.name}, provincia di {PROVINCE_NAMES[resort.province]}</span>
              <span aria-hidden="true">{resort.short}</span>
            </h1>
            <NowLine slug={resort.slug} className={styles.line} />
          </div>
        }
      />

      <section className={styles.stats} aria-label="Numeri della discesa">
        <p data-m="gate"><b className="display"><Digits value={run.drop} /><small> m</small></b>di dislivello</p>
        <p data-m="gate"><b className="display"><Digits value={Math.round(run.lengthKm * 10) / 10} decimals={1} /><small> km</small></b>di linea, dalla cima alla base</p>
        <p data-m="gate"><b className="display"><Digits value={run.maxSlope} /><small>%</small></b>il tratto più ripido</p>
        {resort.km && <p data-m="gate"><b className="display"><Digits value={resort.km.total} decimals={Number(!Number.isInteger(resort.km.total))} /><small> km</small></b>di piste in tutto</p>}
        <p className={styles.caveat}>Dislivello, lunghezza e pendenza sono misurati sul rilievo lungo la linea del modello, non sono dati di gara.</p>
      </section>

      <section id="neve" className={styles.snow} aria-labelledby="titolo-neve">
        <h2 id="titolo-neve" className={`display ${styles.heading}`}>Condizioni pista</h2>
        <div className={styles.snowGrid}>
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} />
        </div>
        <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
      </section>

      <section className={styles.strip} aria-hidden="true">
        <p className="display" data-m="strip">{`${resort.short} ${formatNumber(resort.max)} m `.repeat(4)}</p>
      </section>

      <section id="storie" className={styles.stories} aria-label="Storie">
        {second && <Image src={second.src} alt={second.alt} width={second.width} height={second.height} sizes="(min-width: 64rem) 45vw, 100vw" className={styles.photo} />}
        <div>
          <p className={styles.second}>{content.about[1]}</p>
          {content.stories.map(({ title, text }) => (
            <article key={title} className={styles.story} data-m="gate">
              <h3 className="display">{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="skipass" className={styles.pass} aria-labelledby="titolo-skipass">
        <div>
          <h2 id="titolo-skipass" className={`display ${styles.heading}`}>Skipass</h2>
          <ul className={styles.slopes} aria-label="Piste per difficoltà">
            {slopes.map(({ key, label, km, share }) => (
              <li key={key} data-level={key} style={cssVars({ "--quota": share })}><b>{formatNumber(km)} km</b> {label}</li>
            ))}
          </ul>
        </div>
        <Skipass resort={resort} />
      </section>
    </PageMotion>
  );
}

function splitName(index: number, count: number): string {
  if (index === count - 1) {
    return "Traguardo";
  }
  return `Intermedio ${index + 1}`;
}
