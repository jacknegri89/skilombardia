import Image from "next/image";
import { ModelStage } from "@/experience/model/ModelStage";
import { PROVINCE_NAMES, SEASON } from "@/data/resorts";
import { formatDate, formatNumber } from "@/lib/format";
import { Forecast, Now, NowLine } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { difficulties, resortFacts } from "../../shared/facts";
import { PageMotion } from "../PageMotion";
import type { LayoutProps } from "../types";
import styles from "./Giornale.module.css";

function openingNews({ status, opening }: LayoutProps["resort"]): string {
  if (status === "fermo") {
    return "Impianti fermi";
  }
  if (opening) {
    return `Apertura: ${formatDate(opening)}`;
  }
  return "Apertura da confermare";
}

/** Prima pagina di un quotidiano di valle: colonne, filetti, foto a retino e annunci economici. */
export function Giornale({ resort, content, photos, model, skipass, palette }: LayoutProps) {
  const [cover, second] = photos;
  const [lead, ...others] = content.stories;
  const facts = resortFacts(resort);
  const slopes = difficulties(resort);
  return (
    <PageMotion layout="giornale" className={styles.paper}>
      <header id="benvenuti" className={styles.masthead}>
        <p className={styles.ear}><b>{resort.area}</b>provincia di {PROVINCE_NAMES[resort.province]}</p>
        <h1><span className="sr-only">{resort.name}: </span><span className={styles.paperName}>Il Bollettino di {resort.short}</span></h1>
        <p className={styles.ear}><b>{openingNews(resort)}</b>{formatNumber(resort.min)}–{formatNumber(resort.max)} metri</p>
      </header>
      <div className={styles.dateline}>
        <span>Inverno {SEASON}</span>
        <NowLine slug={resort.slug} />
        <span>{content.kicker}</span>
      </div>

      <section className={styles.front} aria-label="Prima pagina">
        <div className={styles.lead}>
          <h2 className={styles.banner} data-m="headline">{content.manifesto}</h2>
          {cover && (
            <figure className={styles.halftone} data-m="halftone">
              <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} preload sizes="(min-width: 64rem) 66vw, 100vw" />
              <figcaption>{cover.alt}. Foto {cover.author}</figcaption>
            </figure>
          )}
        </div>
        <div className={styles.side}>
          <h3 data-m="headline">{content.aboutTitle}</h3>
          <p className={styles.dropcap}>{content.about[0]}</p>
          <p>{content.about[1]}</p>
          <dl className={styles.table}>
            {facts.map(({ value, unit, label }) => <div key={label}><dt>{label}</dt><dd>{value} {unit}</dd></div>)}
            {slopes.map(({ key, label, km }) => <div key={key}><dt>piste {label}</dt><dd>{formatNumber(km)} km</dd></div>)}
          </dl>
        </div>
      </section>

      <section id="neve" className={styles.weather} aria-labelledby="titolo-neve">
        <h2 id="titolo-neve" data-m="headline">Il tempo in quota</h2>
        <div className={styles.weatherGrid}>
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} className={styles.forecast} />
        </div>
      </section>

      <section id="modello" className={styles.chart} aria-labelledby="titolo-modello">
        <div className={styles.chartText}>
          <h2 id="titolo-modello" data-m="headline">La montagna, vista da vicino</h2>
          <p>Il rilievo è quello vero, ricostruito dalle quote al suolo. Il cursore scopre la stessa valle alla fine di novembre e alla fine di dicembre, fotografata dal satellite.</p>
        </div>
        <ModelStage slug={resort.slug} name={resort.name} inks={palette} className={styles.model} />
      </section>

      <section id="storie" className={styles.stories} aria-label="Storie">
        {lead && (
          <article className={styles.opening}>
            <h2 data-m="headline">{lead.title}</h2>
            <p className={styles.columns}>{lead.text}</p>
          </article>
        )}
        <div className={styles.briefs}>
          {others.map(({ title, text }) => (
            <article key={title}>
              <h3 data-m="headline">{title}</h3>
              <p>{text}</p>
            </article>
          ))}
          {second && (
            <figure className={styles.halftone} data-m="halftone">
              <Image src={second.src} alt={second.alt} width={second.width} height={second.height} sizes="(min-width: 64rem) 33vw, 100vw" />
            </figure>
          )}
        </div>
      </section>

      <section className={styles.cams} aria-labelledby="titolo-webcam">
        <h2 id="titolo-webcam" data-m="headline">Fotografie dell&apos;ultima ora</h2>
        <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
      </section>

      <section id="skipass" className={styles.classified} aria-labelledby="titolo-skipass">
        <h2 id="titolo-skipass" data-m="headline">Listino skipass</h2>
        <Skipass resort={resort} />
      </section>
    </PageMotion>
  );
}
