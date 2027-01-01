"use client";

import { useEffect, useState } from "react";
import { AVALANCHE_LABELS } from "@/lib/meteo";
import { LAYERS, useExperience, type Layer } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import styles from "./Controls.module.css";
import { AVALANCHE_COLORS } from "./pinLabel";

const LABELS: Record<Layer, string> = { tappe: "Tappe", meteo: "Meteo", neve: "Neve", skipass: "Skipass", valanghe: "Valanghe" };
const ICONS: Record<Layer, string> = {
  tappe: "M4 19L10 8l4 6 2-3 4 8zM16 5h5M16 5v6",
  meteo: "M12 4v2M5 7l1.4 1.4M19 7l-1.4 1.4M8.5 13a3.5 3.5 0 1 1 7 0M7 19h10a3 3 0 0 0 0-6h-1M7 19a3 3 0 0 1 0-6h1.5",
  neve: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5",
  skipass: "M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14 6v12",
  valanghe: "M12 4l9 16H3zM12 10v4M12 17v.5",
};
const PLAY_STEP_MS = 420;

const hourFormat = new Intl.DateTimeFormat("it-IT", { weekday: "long", hour: "2-digit", minute: "2-digit" });

/** La licenza chiede il collegamento accanto ai dati. */
function WeatherCredit() {
  return <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Dati Open-Meteo<span className="sr-only"> (nuova scheda)</span></a>;
}

export function Legend({ layer }: { layer: Layer }) {
  if (layer === "tappe") {
    return <p>I numeri rossi sono le 12 tappe della linea, i triangoli le 23 deviazioni.</p>;
  }
  if (layer === "meteo") {
    return <p>Temperatura e cielo in cima agli impianti. Nuvole, neve e pioggia seguono la previsione ora per ora. <WeatherCredit /></p>;
  }
  if (layer === "neve") {
    return <p>Neve al suolo in cima, stimata dal modello meteo: più alta la colonna, più neve c&apos;è. <WeatherCredit /></p>;
  }
  if (layer === "skipass") {
    return <p>Giornaliero adulto nei giorni di festa, dal listino del gestore. Il trattino indica un prezzo non trovato.</p>;
  }
  return (
    <ul className={styles.dangers}>
      {AVALANCHE_LABELS.map((label, level) => level > 0 && <li key={label}><i style={{ background: AVALANCHE_COLORS[level] }} />{level} {label}</li>)}
    </ul>
  );
}

export function TimeSlider() {
  const data = useMeteo((state) => state.data);
  const hour = useExperience((state) => state.hour);
  const setHour = useExperience((state) => state.setHour);
  const [playing, setPlaying] = useState(false);
  const last = (data?.hours.length ?? 1) - 1;

  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = window.setInterval(() => {
      const current = useExperience.getState().hour;
      if (current >= last) {
        setHour(0);
        setPlaying(false);
        return;
      }
      setHour(current + 1);
    }, PLAY_STEP_MS);
    return () => window.clearInterval(timer);
  }, [playing, last, setHour]);

  if (!data) {
    return null;
  }
  const label = hourFormat.format(new Date(data.hours[hour] ?? data.hours[0]!));
  let icon = "M8 5l11 7-11 7z";
  let action = "Fai scorrere le prossime 48 ore";
  if (playing) {
    icon = "M7 5h4v14H7zM13 5h4v14h-4z";
    action = "Ferma lo scorrimento delle ore";
  }
  return (
    <div className={styles.time}>
      <button type="button" onClick={() => setPlaying(!playing)} aria-label={action}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} fill="currentColor" /></svg>
      </button>
      <label>
        <span>{label}</span>
        <input
          type="range"
          min={0}
          max={last}
          value={hour}
          aria-label="Ora della previsione"
          aria-valuetext={label}
          style={{ "--fill": `${(hour / last) * 100}%` } as React.CSSProperties}
          onChange={(event) => {
            setPlaying(false);
            setHour(Number(event.target.value));
          }}
        />
      </label>
    </div>
  );
}

/** `brief`: sul telefono restano le cinque voci, l'ora sta nelle opzioni. */
export function LayerSwitch({ brief }: { brief: boolean }) {
  const layer = useExperience((state) => state.layer);
  const setLayer = useExperience((state) => state.setLayer);
  const status = useMeteo((state) => state.status);
  const needsMeteo = layer === "meteo" || layer === "neve" || layer === "valanghe";

  return (
    <section className={styles.panel} aria-label="Che cosa mostra la mappa">
      <fieldset className={styles.layers} aria-label="Strato della mappa">
        {LAYERS.map((item) => (
          <button key={item} type="button" aria-pressed={item === layer} onClick={() => setLayer(item)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[item]} /></svg>
            {LABELS[item]}
          </button>
        ))}
      </fieldset>
      {layer === "meteo" && !brief && <TimeSlider />}
      <div className={styles.legend}>
        {needsMeteo && status === "error" && <output>Il servizio meteo non risponde. Riprova fra qualche minuto.</output>}
        {!(needsMeteo && status === "error") && <Legend layer={layer} />}
      </div>
    </section>
  );
}
