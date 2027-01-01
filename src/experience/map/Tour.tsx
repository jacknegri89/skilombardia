"use client";

import { useState, type CSSProperties } from "react";
import { measureEm } from "@/components/resort/shared/fit";
import { cssVars } from "@/components/resort/shared/theme";
import { useReducedMotion } from "@/components/ui/useMediaQuery";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { mainResorts } from "@/data/resorts";
import { dayPrice, formatEuro } from "@/data/skipass";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import { isNight } from "./daylight";
import styles from "./Tools.module.css";

const STAY_SECONDS = 5;

export function TourStart() {
  const setTour = useExperience((state) => state.setTour);
  return (
    <button type="button" className={styles.pill} data-main onClick={() => setTour(0)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg>
      Fai il giro
    </button>
  );
}

function Facts({ slug }: { slug: string }) {
  const data = useMeteo((state) => state.data);
  const hour = useExperience((state) => state.hour);
  const weather = data?.resorts[slug];
  const price = dayPrice(slug);
  return (
    <ul className={styles.facts}>
      {weather && (
        <li>
          <WeatherIcon code={weather.top.code[hour] ?? 0} night={isNight(data.hours[hour])} />
          <b>{weather.top.temperature[hour]}°</b> in cima
        </li>
      )}
      {weather && <li><b>{weather.depthTop} cm</b> di neve</li>}
      {price !== null && <li><b>{formatEuro(price)}</b> al giorno</li>}
    </ul>
  );
}

/** Il giro delle 12 tappe: il mezzo viaggia, la camera lo segue, la scheda racconta dove si è. */
export function TourCard({ stop }: { stop: number }) {
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const arrived = useExperience((state) => state.tourArrived);
  const setTour = useExperience((state) => state.setTour);
  const select = useExperience((state) => state.select);
  const resort = mainResorts[stop]!;
  const last = stop === mainResorts.length - 1;

  const next = () => {
    if (last) {
      setTour(null);
      return;
    }
    setTour(stop + 1);
  };
  let status = "In viaggio verso la tappa";
  if (arrived) {
    status = "Tappa";
  }
  let icon = "M7 5h4v14H7zM13 5h4v14h-4z";
  let action = "Metti in pausa il giro";
  if (paused) {
    icon = "M8 5l11 7-11 7z";
    action = "Riprendi il giro";
  }
  let forward = "Tappa successiva";
  if (last) {
    forward = "Fine del giro";
  }

  return (
    <section className={styles.tour} aria-label="Giro guidato">
      <div aria-live="polite">
        <p className={styles.step}>{status} {stop + 1} di {mainResorts.length}</p>
        <h2 className="display" style={cssVars({ "--em": measureEm(resort.short, 125) })}>{resort.short}</h2>
      </div>
      <button type="button" className={styles.end} onClick={() => setTour(null)} aria-label="Esci dal giro">×</button>
      <Facts slug={resort.slug} />
      <div className={styles.controls}>
        <button type="button" onClick={() => setTour(stop - 1)} disabled={stop === 0} aria-label="Tappa precedente">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
        </button>
        {!reduced && (
          <button type="button" onClick={() => setPaused(!paused)} aria-label={action}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} fill="currentColor" /></svg>
          </button>
        )}
        <button type="button" onClick={next} aria-label={forward}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
        </button>
        <button type="button" className={styles.open} onClick={() => select(resort.slug)}>Apri la tappa</button>
      </div>
      {arrived && !reduced && (
        <span
          key={stop}
          className={styles.wait}
          data-paused={paused}
          style={{ "--stay": `${STAY_SECONDS}s` } as CSSProperties}
          onAnimationEnd={next}
        />
      )}
    </section>
  );
}
