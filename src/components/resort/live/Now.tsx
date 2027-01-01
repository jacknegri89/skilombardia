"use client";

import { cx } from "@/components/ui/cx";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { isNight } from "@/experience/map/daylight";
import { formatNumber } from "@/lib/format";
import { AVALANCHE_LABELS, skyLabel, type ResortMeteo } from "@/lib/meteo";
import { useMeteo } from "@/store/meteo";
import { OpenToday } from "./OpenToday";
import styles from "./Live.module.css";

function useResortMeteo(slug: string) {
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);
  return { meteo: data?.resorts[slug], hour: data?.hours[0], status };
}

function Waiting({ status }: { status: string }) {
  if (status === "error") {
    return <p className={styles.waiting}>Il servizio meteo non risponde. Riprova fra qualche minuto.</p>;
  }
  return <p className={styles.waiting}>Leggo il meteo in quota…</p>;
}

function Danger({ level }: { level: number }) {
  return (
    <div>
      <dt>Pericolo valanghe</dt>
      <dd>{level} <small>{AVALANCHE_LABELS[level]}</small></dd>
    </div>
  );
}

function Figures({ meteo }: { meteo: ResortMeteo }) {
  return (
    <dl className={styles.figures}>
      <div><dt>Neve in cima</dt><dd>{meteo.depthTop} <small>cm</small></dd></div>
      <div><dt>Neve alla base</dt><dd>{meteo.depthBase} <small>cm</small></dd></div>
      <div><dt>Fresca in 72 ore</dt><dd>{meteo.fresh} <small>cm</small></dd></div>
      <div><dt>Vento in cima</dt><dd>{meteo.top.wind[0]} <small>km/h</small></dd></div>
      {meteo.freezing !== null && <div><dt>Zero termico</dt><dd>{formatNumber(meteo.freezing)} <small>m</small></dd></div>}
      {meteo.avalanche !== null && <Danger level={meteo.avalanche} />}
    </dl>
  );
}

/** Condizioni di adesso, in cima e alla base, e aperture di oggi. */
export function Now({ slug, className }: { slug: string; className?: string }) {
  const { meteo, hour, status } = useResortMeteo(slug);
  if (!meteo) {
    return <div className={cx(styles.now, className)}><Waiting status={status} /><OpenToday slug={slug} /></div>;
  }
  const code = meteo.top.code[0] ?? 0;
  return (
    <div className={cx(styles.now, className)}>
      <div className={styles.sky}>
        <WeatherIcon code={code} night={isNight(hour)} className={styles.icon} />
        <p>
          <strong className="display">{meteo.top.temperature[0]}°</strong>
          <span>{skyLabel(code)} in cima, {meteo.base.temperature[0]}° alla base</span>
        </p>
      </div>
      <Figures meteo={meteo} />
      <OpenToday slug={slug} />
    </div>
  );
}

/** Riga breve per copertine e testate. */
export function NowLine({ slug, className }: { slug: string; className?: string }) {
  const { meteo, hour } = useResortMeteo(slug);
  if (!meteo) {
    return <p className={cx(styles.nowLine, className)}>&nbsp;</p>;
  }
  const code = meteo.top.code[0] ?? 0;
  return (
    <p className={cx(styles.nowLine, className)}>
      <WeatherIcon code={code} night={isNight(hour)} className={styles.lineIcon} />
      <span><b>{meteo.top.temperature[0]}°</b> {skyLabel(code)}</span>
      <span><b>{meteo.depthTop} cm</b> di neve<span className={styles.where}> in cima</span></span>
    </p>
  );
}

const weekday = new Intl.DateTimeFormat("it-IT", { weekday: "short", timeZone: "UTC" });
const dayNumber = new Intl.DateTimeFormat("it-IT", { day: "numeric", timeZone: "UTC" });

/** Sette giorni in quota, con la neve attesa. */
export function Forecast({ slug, className }: { slug: string; className?: string }) {
  const { meteo, status } = useResortMeteo(slug);
  if (!meteo) {
    return <div className={cx(styles.forecast, className)}><Waiting status={status} /></div>;
  }
  const heaviest = Math.max(10, ...meteo.daily.map(({ snow }) => snow));
  return (
    <ol className={cx(styles.forecast, className)} aria-label="Previsione per sette giorni in cima">
      {meteo.daily.map(({ date, code, min, max, snow }) => (
        <li key={date}>
          <span className={styles.day}>{weekday.format(new Date(date))} {dayNumber.format(new Date(date))}</span>
          <WeatherIcon code={code} className={styles.dayIcon} />
          <span className="sr-only">{skyLabel(code)}</span>
          <span className={styles.range}><b>{max}°</b> {min}°</span>
          <span className={styles.snowfall}>
            <i style={{ height: `${(snow / heaviest) * 100}%` }} />
          </span>
          <span className={styles.snowText}>{formatNumber(snow)} cm</span>
        </li>
      ))}
    </ol>
  );
}
