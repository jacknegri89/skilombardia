"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Compare } from "@/components/compare/Compare";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { getResort } from "@/data/resorts";
import { buyLink, dayPrice, formatEuro } from "@/data/skipass";
import type { Resort } from "@/data/types";
import { skyLabel, type ResortMeteo } from "@/lib/meteo";
import { openText, type Opening } from "@/lib/openings";
import { alertText, snowAlert, todayInItaly, type Threshold } from "@/lib/snow";
import { usePreferences } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { useOpenings } from "@/store/openings";
import { useSavedReady } from "@/store/useSavedReady";
import { FavouriteButton } from "./FavouriteButton";
import styles from "./Favourites.module.css";
import { SnowPush } from "./SnowPush";

const MAX_COMPARED = 3;

function nextSnow({ daily }: ResortMeteo): string {
  const total = daily.slice(1, 4).reduce((sum, { snow }) => sum + snow, 0);
  if (total < 1) {
    return "nessuna nevicata nei prossimi 3 giorni";
  }
  return `${Math.round(total)} cm previsti nei prossimi 3 giorni`;
}

type Covers = Record<string, string>;

interface CardProps {
  resort: Resort;
  cover: string | undefined;
  meteo: ResortMeteo | undefined;
  opening: Opening | null | undefined;
  failed: boolean;
  snowCm: Threshold;
}

function Card({ resort, cover, meteo, opening, failed, snowCm }: CardProps) {
  const { slug, short, area } = resort;
  const price = dayPrice(slug);
  const buy = buyLink(slug);
  const code = meteo?.top.code[0] ?? 0;
  const alert = meteo && snowAlert(slug, meteo, todayInItaly(), snowCm);
  return (
    <li className={styles.card}>
      <span className={styles.photo}>{cover && <Image src={cover} alt="" fill sizes="(max-width: 47.5rem) 30vw, 22rem" />}</span>
      <div className={styles.text}>
        <h2><TransitionLink href={`/comprensori/${slug}`}>{short}</TransitionLink></h2>
        <p className={styles.area}>{area}</p>
        {meteo && (
          <p className={styles.now}>
            <WeatherIcon code={code} className={styles.icon} />
            <span className="sr-only">{skyLabel(code)}, </span>{meteo.top.temperature[0]}°
            <b>{meteo.depthTop} cm in cima</b>
          </p>
        )}
        {opening && <p>Aperti oggi {openText(opening)}</p>}
        {alert && <p className={styles.alert}>{alertText(alert)}</p>}
        {meteo && !alert && <p className={styles.coming}>{nextSnow(meteo)}</p>}
        {!meteo && failed && <p className={styles.coming}>Il servizio meteo non risponde.</p>}
        {!meteo && !failed && <p className={styles.coming}>Leggo neve e meteo…</p>}
        <p className={styles.price}>
          {price !== null && <b>{formatEuro(price)}</b>}
          {buy && <a href={buy.href} target="_blank" rel="noopener noreferrer">{buy.label}<span className="sr-only"> di {short} (nuova scheda)</span></a>}
        </p>
      </div>
      <FavouriteButton slug={slug} className={styles.star} />
    </li>
  );
}

interface FavouritesProps {
  covers: Covers;
  /** Comprensori di cui si leggono le aperture. */
  publishers: readonly string[];
}

export function Favourites({ covers, publishers }: FavouritesProps) {
  const snowCm = usePreferences((state) => state.snowCm);
  const favourites = usePreferences((state) => state.favourites);
  const ready = useSavedReady();
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);
  const loadMeteo = useMeteo((state) => state.load);
  const openings = useOpenings((state) => state.data);
  const loadOpenings = useOpenings((state) => state.load);
  const [comparing, setComparing] = useState(false);
  const saved = favourites.map(getResort).filter((resort) => resort !== undefined);

  useEffect(() => {
    void loadMeteo();
    void loadOpenings();
  }, [loadMeteo, loadOpenings]);

  let compareText = "Confrontali";
  if (saved.length > MAX_COMPARED) {
    compareText = `Confronta i primi ${MAX_COMPARED}`;
  }
  return (
    <div className={styles.page}>
      <h1 className={`display ${styles.title}`}>Preferiti</h1>
      {ready && saved.length === 0 && (
        <div className={styles.empty}>
          <p>Non segui ancora nessun comprensorio. Tocca la stella su una tappa della mappa o in cima a una scheda: qui trovi ogni giorno neve, meteo e prezzo.</p>
          <TransitionLink href="/" className={styles.main}>Scegli dalla mappa</TransitionLink>
          <TransitionLink href="/comprensori">Apri l&apos;elenco</TransitionLink>
        </div>
      )}
      {saved.length > 0 && (
        <>
          <ul className={styles.list}>
            {saved.map((resort) => <Card key={resort.slug} resort={resort} cover={covers[resort.slug]} meteo={data?.resorts[resort.slug]} opening={openings?.resorts[resort.slug]} failed={status === "error"} snowCm={snowCm} />)}
          </ul>
          <div className={styles.foot}>
            {saved.length > 1 && <button type="button" className={styles.main} onClick={() => setComparing(true)}>{compareText}</button>}
            <p>L&apos;elenco resta in questo browser: su un altro dispositivo riparte da zero.</p>
          </div>
          <SnowPush publishers={publishers} />
        </>
      )}
      <Compare slugs={favourites.slice(0, MAX_COMPARED)} open={comparing} onClose={() => setComparing(false)} />
    </div>
  );
}
