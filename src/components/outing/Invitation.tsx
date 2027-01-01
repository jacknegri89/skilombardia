"use client";

import Image from "next/image";
import { useEffect } from "react";
import { ShareButton } from "@/components/shell/ShareButton";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { buyLink, dayPrice, formatEuro } from "@/data/skipass";
import type { Resort, ResortPhoto } from "@/data/types";
import { addDays, longDate } from "@/lib/days";
import { isOpen } from "@/lib/finder";
import { directions } from "@/lib/maps";
import { skyLabel } from "@/lib/meteo";
import { answerKey, readOuting, writeOuting, type Outing } from "@/lib/outing";
import { todayInItaly } from "@/lib/snow";
import { useHash } from "@/lib/useHash";
import { useMeteo } from "@/store/meteo";
import { Guests } from "./Guests";
import styles from "./Invitation.module.css";

/** Il servizio meteo copre oggi e i sei giorni dopo. */
const FORECAST_AHEAD = 6;

function meetingText({ time, meeting }: Outing): string {
  if (time && meeting) {
    return `Ritrovo alle ${time}, ${meeting}`;
  }
  if (time) {
    return `Ritrovo alle ${time}`;
  }
  if (meeting) {
    return `Ritrovo: ${meeting}`;
  }
  return "";
}

function Weather({ slug, date }: { slug: string; date: string }) {
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);
  const load = useMeteo((state) => state.load);
  useEffect(() => {
    void load();
  }, [load]);

  const today = todayInItaly();
  if (date < today) {
    return <p>Questa uscita è già passata.</p>;
  }
  if (date > addDays(today, FORECAST_AHEAD)) {
    return <p>Le previsioni arrivano una settimana prima: riapri il link da {longDate(addDays(date, -FORECAST_AHEAD))}.</p>;
  }
  const meteo = data?.resorts[slug];
  const day = meteo?.daily.find((item) => item.date === date);
  if (meteo && day) {
    return (
      <>
        <WeatherIcon code={day.code} className={styles.icon} />
        <p><b>{skyLabel(day.code)}, da {day.min}° a {day.max}°</b> in cima. {day.snow > 0 && `Previsti ${day.snow} cm di neve nuova. `}Oggi a terra ce ne sono {meteo.depthTop} cm.</p>
      </>
    );
  }
  if (status === "error" || data) {
    return <p>Le previsioni per questo giorno non sono disponibili adesso.</p>;
  }
  return <p>Leggo le previsioni…</p>;
}

function Details({ resort, outing }: { resort: Resort; outing: Outing }) {
  const price = dayPrice(resort.slug);
  const buy = buyLink(resort.slug);
  const meeting = meetingText(outing);
  const link = writeOuting(outing);
  const past = outing.date < todayInItaly();
  const closed = !past && !isOpen(resort, outing.date);
  let message = `Si va a sciare a ${resort.short} ${longDate(outing.date)}.`;
  if (meeting) {
    message += ` ${meeting}.`;
  }
  let priceText = "Il gestore non pubblica il prezzo del giornaliero.";
  if (price !== null) {
    priceText = `Fino a ${formatEuro(price)} a testa, giornaliero adulto di listino.`;
  }
  return (
    <>
      <p className={cx("display", styles.date)}>{longDate(outing.date)}</p>
      {meeting && <p className={styles.meeting}>{meeting}</p>}
      {closed && <p className={styles.closed}>Quel giorno il comprensorio risulta chiuso o non ancora aperto: controlla con il gestore.</p>}
      {outing.group && !past && <Guests key={answerKey(outing)} group={outing} />}
      <div className={styles.weather}><Weather slug={resort.slug} date={outing.date} /></div>
      <p className={styles.price}>{priceText}</p>
      <div className={styles.actions}>
        <ShareButton title={`Si va a ${resort.short}`} text={message} path={`/uscita/${resort.slug}${link}`} label="Manda agli amici" className={styles.main} />
        {buy && <a href={buy.href} target="_blank" rel="noopener noreferrer">{buy.label}<span className="sr-only"> (nuova scheda)</span></a>}
        <a href={directions(resort.base)} target="_blank" rel="noopener noreferrer">Come arrivare<span className="sr-only"> (nuova scheda)</span></a>
        <TransitionLink href={`/comprensori/${resort.slug}`}>Neve, piste e webcam</TransitionLink>
        <TransitionLink href={`/uscita${link}&dove=${resort.slug}`}>Cambia giorno o ritrovo</TransitionLink>
      </div>
    </>
  );
}

export function Invitation({ resort, photo }: { resort: Resort; photo: ResortPhoto | null }) {
  const hash = useHash();
  const outing = readOuting(hash ?? "");
  return (
    <article className={styles.page}>
      <div className={styles.photo}>{photo && <Image src={photo.src} alt={photo.alt} fill preload sizes="(max-width: 64rem) 100vw, 50vw" />}</div>
      <div className={styles.text}>
        <h1 className={styles.title}>Si va a sciare a {resort.short}</h1>
        {outing && <Details resort={resort} outing={outing} />}
        {hash !== null && !outing && (
          <>
            <p className={styles.meeting}>In questo link manca il giorno: forse è stato copiato a metà.</p>
            <div className={styles.actions}><TransitionLink href={`/uscita#dove=${resort.slug}`} className={styles.main}>Prepara un invito</TransitionLink></div>
          </>
        )}
      </div>
    </article>
  );
}
