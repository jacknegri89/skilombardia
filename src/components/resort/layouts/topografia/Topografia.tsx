import Image from "next/image";
import type { ReactNode } from "react";
import { ModelStage } from "@/experience/model/ModelStage";
import { PROVINCE_NAMES } from "@/data/resorts";
import type { LatLon } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { ProfileChart } from "../../about/ProfileChart";
import { createProfile } from "../../about/profile";
import { Forecast, Now } from "../../live/Now";
import { Skipass } from "../../live/Skipass";
import { Webcams } from "../../live/Webcams";
import { FittedTitle } from "../../shared/FittedTitle";
import type { SectionId } from "../../shared/sections";
import { PageMotion } from "../PageMotion";
import type { LayoutProps } from "../types";
import styles from "./Topografia.module.css";

function sexagesimal(value: number): string {
  const degrees = Math.floor(value);
  const minutes = Math.floor((value - degrees) * 60);
  const seconds = Math.round(((value - degrees) * 60 - minutes) * 60);
  return `${degrees}° ${String(minutes).padStart(2, "0")}′ ${String(seconds).padStart(2, "0")}″`;
}

function coordinates([lat, lon]: LatLon): string {
  return `${sexagesimal(lat)} N, ${sexagesimal(lon)} E`;
}

interface SheetProps {
  id?: SectionId;
  /** Quota a cui si trova il foglio, come su un cartello di sentiero. */
  elevation: number;
  title: string;
  children: ReactNode;
}

function Sheet({ id, elevation, title, children }: SheetProps) {
  return (
    <section id={id} className={styles.sheet}>
      <p className={styles.level} aria-hidden="true"><span data-m="leader" />{formatNumber(Math.round(elevation))} m</p>
      <div data-m="survey">
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

/** Carta escursionistica: il rilievo a curve di livello resta fermo, i fogli scendono di quota accanto. */
export function Topografia({ resort, content, photos, model, run, skipass, palette }: LayoutProps) {
  const [cover] = photos;
  const steps = content.stories.length + 5;
  const level = (step: number) => resort.max - ((resort.max - resort.min) * step) / steps;
  return (
    <PageMotion layout="topografia" className={styles.map}>
      <div className={styles.fixed}>
        <ModelStage slug={resort.slug} name={resort.name} look="carta" inks={palette} pitch={0.86} className={styles.model} />
        <p className={styles.frame} aria-hidden="true"><span>{coordinates(resort.top)}</span><span>curve ogni 25 m</span></p>
      </div>

      <div className={styles.sheets}>
        <header id="benvenuti" className={styles.header}>
          <p className={styles.place}>{resort.area}, provincia di {PROVINCE_NAMES[resort.province]}</p>
          <h1><span className="sr-only">{resort.name}</span><span aria-hidden="true"><FittedTitle text={resort.short} maxHeight="36svh" /></span></h1>
          <p className={styles.manifesto}>{content.manifesto}</p>
          <dl className={styles.keys}>
            <div><dt>Partenza</dt><dd>{formatNumber(resort.max)} m</dd></div>
            <div><dt>Arrivo</dt><dd>{formatNumber(resort.min)} m</dd></div>
            {resort.km && <div><dt>Piste</dt><dd>{formatNumber(resort.km.total)} km</dd></div>}
            <div><dt>Impianti</dt><dd>{resort.lifts}</dd></div>
          </dl>
        </header>

        <Sheet elevation={level(1)} title={content.aboutTitle}>
          <p>{content.about[0]}</p>
          {cover && <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(min-width: 64rem) 45vw, 100vw" className={styles.photo} />}
          <p>{content.about[1]}</p>
        </Sheet>

        <Sheet id="neve" elevation={level(2)} title="Condizioni di oggi">
          <Now slug={resort.slug} />
          <Forecast slug={resort.slug} className={styles.gap} />
        </Sheet>

        <Sheet elevation={level(3)} title="Sezione della discesa">
          <ProfileChart profile={createProfile(model)} max={resort.max} min={resort.min} />
          <p className={styles.gap}>Pendenza media {run.averageSlope}%, tratto più ripido {run.maxSlope}%. Sono misure sul rilievo lungo la linea tracciata qui a fianco, non dati ufficiali delle piste.</p>
        </Sheet>

        {content.stories.map(({ title, text }, i) => (
          <Sheet key={title} id={firstStory(i)} elevation={level(4 + i)} title={title}><p>{text}</p></Sheet>
        ))}

        <Sheet elevation={level(steps - 1)} title="Osservazione diretta">
          <Webcams name={resort.name} webcams={skipass.webcams} satellite={model.now} />
        </Sheet>

        <Sheet id="skipass" elevation={resort.min} title="Skipass">
          <Skipass resort={resort} />
        </Sheet>
      </div>
    </PageMotion>
  );
}

function firstStory(index: number): SectionId | undefined {
  if (index === 0) {
    return "storie";
  }
  return undefined;
}
