"use client";

import { useState, useSyncExternalStore } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { getResort } from "@/data/resorts";
import { THRESHOLDS } from "@/lib/snow";
import { usePreferences } from "@/store/experience";
import styles from "./SnowPush.module.css";
import { pushState, syncPush, turnOff, turnOn, type PushState } from "./pushClient";

const never = () => () => undefined;
const names = new Intl.ListFormat("it");

const EXPLAIN: Record<PushState, string> = {
  acceso: "Accesi su questo dispositivo: controllo le previsioni ogni giorno verso le 7 e verso le 18, le aperture a metà mattina.",
  spento: "Ricevi una notifica quando nevica o riapre un comprensorio che segui, anche a sito chiuso.",
  negato: "Le notifiche di questo sito sono bloccate: sbloccale nelle impostazioni del browser e ricarica la pagina.",
  installa: "Su iPhone e iPad gli avvisi arrivano solo dal sito installato: in Safari tocca Condividi, poi “Aggiungi alla schermata Home”, e accendili da lì.",
  assente: "Questo browser non riceve notifiche: quelli sulla neve compaiono comunque quando apri il sito.",
};

/** Dice per quali preferiti l'avviso di apertura può arrivare davvero. */
function coverage(favourites: readonly string[], publishers: readonly string[]): string {
  const covered = favourites.filter((slug) => publishers.includes(slug));
  if (covered.length === 0) {
    return "Nessuno dei tuoi preferiti pubblica le aperture in una forma che riesco a leggere.";
  }
  if (covered.length === favourites.length) {
    return "Dopo almeno otto giorni di chiusura, per tutti i tuoi preferiti.";
  }
  return `Dopo almeno otto giorni di chiusura, solo per chi pubblica le aperture: ${names.format(covered.map((slug) => getResort(slug)?.short ?? slug))}.`;
}

interface SnowPushProps {
  /** Comprensori di cui si leggono le aperture. */
  publishers: readonly string[];
}

/** Scelte e interruttore delle notifiche sui preferiti. */
export function SnowPush({ publishers }: SnowPushProps) {
  const on = usePreferences((state) => state.push !== null);
  const favourites = usePreferences((state) => state.favourites);
  const snowCm = usePreferences((state) => state.snowCm);
  const openingPush = usePreferences((state) => state.openingPush);
  const setSnowCm = usePreferences((state) => state.setSnowCm);
  const setOpeningPush = usePreferences((state) => state.setOpeningPush);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");
  // Permessi e tipo di dispositivo si conoscono solo nel browser.
  const state = useSyncExternalStore<PushState | null>(never, () => pushState(on), () => null);

  async function toggle() {
    setBusy(true);
    setProblem("");
    setSaved("");
    try {
      if (state === "acceso") {
        await turnOff();
      } else if (!(await turnOn())) {
        setProblem("Senza il permesso per le notifiche gli avvisi restano spenti.");
      }
    } catch (error) {
      console.error("Avvisi", error);
      setProblem("Non ci sono riuscito: controlla la connessione e riprova.");
    } finally {
      setBusy(false);
    }
  }

  /** Ad avvisi accesi la scelta vale solo quando arriva all'archivio: si manda subito. */
  async function save() {
    setProblem("");
    setSaved("");
    if (state !== "acceso") {
      return;
    }
    try {
      await syncPush();
      setSaved("Scelta salvata.");
    } catch (error) {
      console.error("Avvisi", error);
      setProblem("La scelta non è ancora arrivata agli avvisi: riprovo alla prossima visita.");
    }
  }

  if (!state) {
    return <div className={styles.push} />;
  }
  let label = "Accendi gli avvisi";
  if (state === "acceso") {
    label = "Spegni gli avvisi";
  }
  if (busy) {
    label = "Un momento…";
  }
  const receives = state === "spento" || state === "acceso";
  return (
    <section className={styles.push} aria-labelledby="titolo-avvisi">
      <h2 id="titolo-avvisi">Avvisi</h2>
      <p>{EXPLAIN[state]}</p>
      <fieldset className={styles.choice}>
        <legend>Avvisami della neve da</legend>
        {THRESHOLDS.map((cm) => (
          <label key={cm}>
            <input type="radio" name="soglia-neve" value={cm} checked={cm === snowCm} onChange={() => { setSnowCm(cm); void save(); }} />
            <span>{cm} cm</span>
          </label>
        ))}
      </fieldset>
      {receives && (
        <>
          <label className={styles.opening}>
            <input type="checkbox" checked={openingPush} aria-describedby="nota-aperture" onChange={(event) => { setOpeningPush(event.target.checked); void save(); }} />
            Avvisami quando riapre
          </label>
          <p id="nota-aperture" className={styles.small}>{coverage(favourites, publishers)}</p>
          <button type="button" disabled={busy} onClick={() => void toggle()}>{label}</button>
          <p className={styles.small}>Per mandarli il sito conserva l&apos;indirizzo di notifica di questo browser, i tuoi preferiti e queste scelte, senza nome né email. Se li spegni, li cancella. <TransitionLink href="/privacy">Privacy</TransitionLink></p>
        </>
      )}
      <output className={styles.saved}>{saved}</output>
      <p role="alert" className={styles.problem}>{problem}</p>
    </section>
  );
}
