import Image from "next/image";
import { PROVINCE_NAMES } from "@/data/resorts";
import { formatNumber } from "@/lib/format";
import { Forecast, Now, NowLine } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { difficulties, resortFacts } from "../../shared/facts";
import { widestWord } from "../../shared/fit";
import { FittedTitle } from "../../shared/FittedTitle";
import { cssVars } from "../../shared/theme";
import type { LayoutProps } from "../types";
import { FlightHero } from "./FlightHero";
import styles from "./Vetta.module.css";

/** I grandi comprensori: si entra volando lungo la pista, poi arrivano neve, storie e skipass. */
export function Vetta({ resort, content, photos, model, run, skipass, palette }: LayoutProps) {
  const facts = resortFacts(resort);
  const slopes = difficulties(resort);
  const backdrops = [...photos.map(({ src }) => src), model.now.src];
  const chapters = [
    { key: "manifesto", node: <p className={`display ${styles.manifesto}`} style={cssVars({ "--parola": widestWord(content.manifesto) })}>{content.manifesto}</p> },
    {
      key: "zona",
      node: (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{content.aboutTitle}</h2>
          <p>{content.about[0]}</p>
        </div>
      ),
    },
    {
      key: "numeri",
      node: (
        <dl className={styles.facts}>
          {facts.map(({ value, unit, label }) => (
            <div key={label}><dt>{label}</dt><dd className="display">{value}{unit && <small> {unit}</small>}</dd></div>
          ))}
        </dl>
      ),
    },
    { key: "piste", node: <div className={styles.card}><p>{content.about[1]}</p></div> },
  ];

  return (
    <>
      <FlightHero
        slug={resort.slug}
        name={resort.name}
        look="satellite"
        palette={palette}
        top={run.top}
        base={run.base}
        chapters={chapters}
        className={styles.sky}
        title={
          <>
            <NowLine slug={resort.slug} className={styles.line} />
            <h1>
              <span className="sr-only">{resort.name}, provincia di {PROVINCE_NAMES[resort.province]}</span>
              <span aria-hidden="true"><FittedTitle text={resort.short} maxHeight="34svh" /></span>
            </h1>
          </>
        }
      />

      <section id="neve" className={styles.live} aria-labelledby="titolo-neve">
        <h2 id="titolo-neve" className={`display ${styles.heading}`}>Adesso in quota</h2>
        <div className={styles.liveGrid}>
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} className={styles.forecast} />
        </div>
        <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
      </section>

      <section id="storie" className={styles.stories} aria-label="Storie">
        {content.stories.map(({ title, text }, i) => {
          const src = backdrops[i % backdrops.length]!;
          return (
            <article key={title} className={styles.story} style={cssVars({ "--i": i })}>
              <Image src={src} alt="" fill sizes="100vw" className={styles.storyPhoto} style={{ objectPosition: `${(i * 37) % 100}% ${30 + ((i * 23) % 50)}%` }} />
              <div className={styles.storyText}>
                <h3 className="display">{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          );
        })}
      </section>

      <section id="skipass" className={styles.pass} aria-labelledby="titolo-skipass">
        <div>
          <h2 id="titolo-skipass" className={`display ${styles.heading}`}>Skipass</h2>
          {slopes.length > 0 && (
            <ul className={styles.slopes} aria-label="Piste per difficoltà">
              {slopes.map(({ key, label, km, share }) => (
                <li key={key} data-level={key} style={cssVars({ "--quota": share })}><b>{formatNumber(km)} km</b> {label}</li>
              ))}
            </ul>
          )}
        </div>
        <Skipass resort={resort} />
      </section>
    </>
  );
}
