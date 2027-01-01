import Image from "next/image";
import { ModelStage } from "@/experience/model/ModelStage";
import { PROVINCE_NAMES, SEASON } from "@/data/resorts";
import { formatDate, formatNumber } from "@/lib/format";
import { Forecast, Now, NowLine } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { resortFacts } from "../../shared/facts";
import { Contours, Ridges } from "../../shared/Relief";
import { cssVars } from "../../shared/theme";
import { PageMotion } from "../PageMotion";
import type { LayoutProps } from "../types";
import styles from "./Cartolina.module.css";

function postmark({ opening, status }: LayoutProps["resort"]): string {
  if (status === "fermo") {
    return "Impianti fermi";
  }
  if (opening) {
    return `Aperto dal ${formatDate(opening).replace(/ \d{4}$/, "")}`;
  }
  return `Inverno ${SEASON}`;
}

/** Le stazioni piccole: saluti a grandi lettere, una palla di neve e cartoline sparse sul tavolo. */
export function Cartolina({ resort, content, photos, model, skipass, palette, ridgeCount }: LayoutProps) {
  const [cover] = photos;
  const words = resort.short.split(" ");
  const longest = Math.max(...words.map((word) => word.length));
  const facts = resortFacts(resort);
  let background = "none";
  if (cover) {
    background = `url(${cover.src})`;
  }
  return (
    <PageMotion layout="cartolina" className={styles.table}>
      <section id="benvenuti" className={styles.hero} aria-label="Presentazione">
        <div className={styles.greeting} data-m="greeting">
          <Contours className={styles.contours} />
          <p className={`script ${styles.hello}`}>Saluti da</p>
          <h1 className={styles.name} style={cssVars({ "--lettere": longest, "--righe": words.length })}>
            <span className="sr-only">{resort.name}, provincia di {PROVINCE_NAMES[resort.province]}</span>
            {words.map((word, row) => (
              <span key={word} aria-hidden="true" className={styles.word}>
                {[...word].map((letter, i) => (
                  <span
                    // oxlint-disable-next-line react/no-array-index-key -- le lettere si ripetono e non cambiano ordine
                    key={i}
                    className={styles.letter}
                    data-m="letter"
                    style={{ backgroundImage: background, backgroundPosition: `${(i / Math.max(word.length - 1, 1)) * 100}% ${35 + row * 25}%` }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className={styles.where}>{resort.area}, {formatNumber(resort.max)} m</p>
          <span className={styles.stamp} data-m="stamp">
            <Ridges count={ridgeCount} className={styles.stampRidges} />
            <b>{formatNumber(resort.max)} m</b>
          </span>
          <span className={styles.postmark} data-m="stamp">{postmark(resort)}</span>
        </div>
        <NowLine slug={resort.slug} className={styles.line} />
      </section>

      <section id="modello" className={styles.globe} aria-labelledby="titolo-modello">
        <ModelStage slug={resort.slug} name={resort.name} view="sfera" inks={palette} pitch={0.28} className={styles.model} />
        <div className={styles.about}>
          <h2 id="titolo-modello" className={styles.title}>{content.manifesto}</h2>
          <p>{content.about[0]}</p>
          <p>{content.about[1]}</p>
          <ul className={styles.facts}>
            {facts.map(({ value, unit, label }) => <li key={label}><b>{value} {unit}</b> {label}</li>)}
          </ul>
        </div>
      </section>

      <section id="storie" className={styles.desk} aria-label="Storie">
        {content.stories.map(({ title, text }) => (
          <article key={title} className={styles.card} data-m="card">
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
            <div className={styles.address} aria-hidden="true">
              <span className={styles.miniStamp}><Ridges count={ridgeCount} /></span>
              <span className="script">{resort.short}</span>
              <span>{resort.area}</span>
              <span>{PROVINCE_NAMES[resort.province]}</span>
            </div>
          </article>
        ))}
        {cover && (
          <figure className={styles.print} data-m="card">
            <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(min-width: 64rem) 45vw, 90vw" />
            <figcaption className="script">{resort.short}, {resort.area}</figcaption>
          </figure>
        )}
      </section>

      <section id="neve" className={styles.snow} aria-labelledby="titolo-neve">
        <h2 id="titolo-neve" className={styles.title}>Che tempo fa lassù</h2>
        <div className={styles.snowGrid}>
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} />
        </div>
        <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
      </section>

      <section id="skipass" className={styles.pass} aria-labelledby="titolo-skipass">
        <h2 id="titolo-skipass" className={styles.title}>Lo skipass</h2>
        <Skipass resort={resort} />
      </section>
    </PageMotion>
  );
}
