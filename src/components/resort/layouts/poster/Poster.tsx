import { ModelStage } from "@/experience/model/ModelStage";
import { PROVINCE_NAMES } from "@/data/resorts";
import { formatNumber } from "@/lib/format";
import { Forecast, Now, NowLine } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { resortFacts } from "../../shared/facts";
import { FittedTitle } from "../../shared/FittedTitle";
import { Ridges } from "../../shared/Relief";
import { cssVars } from "../../shared/theme";
import { PageMotion } from "../PageMotion";
import type { LayoutProps } from "../types";
import styles from "./Poster.module.css";

function longestWord(text: string): number {
  return Math.max(...text.split(" ").map((word) => word.length));
}

/** Manifesto di viaggio degli anni Trenta: quattro inchiostri, un sole e la montagna vera che gira. */
export function Poster({ resort, content, model, skipass, palette, ridgeCount }: LayoutProps) {
  const facts = resortFacts(resort);
  return (
    <PageMotion layout="poster" className={styles.poster}>
      <section id="benvenuti" className={styles.hero} aria-label="Presentazione">
        <div className={styles.sheet} data-m="sheet">
          <span className={styles.sun} data-m="sun" />
          <ModelStage slug={resort.slug} name={resort.name} look="stampa" inks={palette} pitch={0.36} className={styles.model} />
          <h1 className={styles.name} data-m="band">
            <span className="sr-only">{resort.name}, provincia di {PROVINCE_NAMES[resort.province]}</span>
            <span aria-hidden="true"><FittedTitle text={resort.short} maxHeight="24svh" /></span>
          </h1>
          <p className={styles.legend} data-m="band"><span>{resort.area}</span><span>{formatNumber(resort.max)} m</span></p>
        </div>
        <div className={styles.pitch}>
          <p className={`script ${styles.kicker}`} data-m="ink">{content.kicker}</p>
          <p className={`display ${styles.manifesto}`} style={cssVars({ "--lunga": longestWord(content.manifesto) })} data-m="ink">{content.manifesto}</p>
          <p className={styles.lead} data-m="ink">{content.about[0]}</p>
          <div data-m="ink"><NowLine slug={resort.slug} /></div>
        </div>
      </section>

      <section className={styles.numbers} aria-label="Numeri">
        {facts.map(({ value, unit, label }) => (
          <p key={label} data-m="block"><b className="display">{value}{unit && <small>{unit}</small>}</b>{label}</p>
        ))}
      </section>

      <section id="storie" className={styles.stories} aria-labelledby="titolo-storie">
        <div className={styles.storiesHead}>
          <h2 id="titolo-storie" className="display">{content.aboutTitle}</h2>
          <p>{content.about[1]}</p>
        </div>
        <div className={styles.prints} data-count={content.stories.length}>
          {content.stories.map(({ title, text }) => (
            <article key={title} className={styles.print} data-m="print">
              <h3>{title}</h3>
              <p>{text}</p>
              <Ridges count={ridgeCount} className={styles.ridges} />
            </article>
          ))}
        </div>
      </section>

      <section id="neve" className={styles.snow} aria-labelledby="titolo-neve">
        <h2 id="titolo-neve" className="display">Quanta neve c&apos;è</h2>
        <div className={styles.snowGrid}>
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} />
        </div>
        <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
      </section>

      <section id="modello" className={styles.compare} aria-labelledby="titolo-modello">
        <h2 id="titolo-modello" className="display">Prima e dopo la neve</h2>
        <ModelStage slug={resort.slug} name={resort.name} inks={palette} className={styles.compareModel} />
      </section>

      <section id="skipass" className={styles.ticketWrap} aria-labelledby="titolo-skipass">
        <div className={styles.ticket}>
          <h2 id="titolo-skipass" className={`display ${styles.stub}`}>Skipass</h2>
          <Skipass resort={resort} />
        </div>
      </section>
    </PageMotion>
  );
}
