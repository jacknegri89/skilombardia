"use client";

import { usePathname } from "next/navigation";
import { getResort } from "@/data/resorts";
import { alertKey, alertText, snowAlerts, todayInItaly } from "@/lib/snow";
import { useExperience, usePreferences } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import styles from "./Notices.module.css";
import { TransitionLink } from "./TransitionLink";

/** Righe mostrate sulla mappa: le altre si leggono nei preferiti. */
const SHOWN = 2;

/** Appena la mappa è libera, dice se nevica sui comprensori seguiti. */
export function SnowNotice() {
  const pathname = usePathname();
  const free = useExperience((state) => state.phase === "map" && state.selected === null && state.tour === null);
  const favourites = usePreferences((state) => state.favourites);
  const seen = usePreferences((state) => state.snowSeen);
  const dismiss = usePreferences((state) => state.dismissSnow);
  const snowCm = usePreferences((state) => state.snowCm);
  const data = useMeteo((state) => state.data);
  if (pathname !== "/" || !free || !data || favourites.length === 0) {
    return null;
  }
  const today = todayInItaly();
  const alerts = snowAlerts(favourites, data, today, snowCm);
  const key = alertKey(alerts, today);
  if (alerts.length === 0 || key === seen) {
    return null;
  }
  const more = alerts.length - SHOWN;
  let link = "Vedi i preferiti";
  if (more > 0) {
    link = `Vedi anche altri ${more}`;
  }
  if (more === 1) {
    link = "Vedi anche un altro";
  }
  return (
    <aside className={styles.snow} aria-label="Neve sui preferiti">
      <h2>Neve sui tuoi preferiti</h2>
      <ul>
        {alerts.slice(0, SHOWN).map((alert) => (
          <li key={alert.slug}>
            <TransitionLink href={`/comprensori/${alert.slug}`}>
              <b>{getResort(alert.slug)?.short}</b> {alertText(alert)}
            </TransitionLink>
          </li>
        ))}
      </ul>
      <TransitionLink href="/preferiti" className={styles.all} onClick={() => dismiss(key)}>{link}</TransitionLink>
      <button type="button" className={styles.close} aria-label="Chiudi l'avviso" onClick={() => dismiss(key)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </aside>
  );
}
