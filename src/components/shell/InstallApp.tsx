"use client";

import { useSyncExternalStore } from "react";
import { needsAppleInstall } from "@/lib/device";
import styles from "./InstallApp.module.css";

/** Evento dei browser basati su Chromium, non ancora nei tipi del DOM. */
interface InstallEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();

function announce(event: InstallEvent | null): void {
  pending = event;
  listeners.forEach((listener) => listener());
}

// L'evento può arrivare prima che il fondo pagina sia montato.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    announce(event as InstallEvent);
  });
  window.addEventListener("appinstalled", () => announce(null));
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

type Way = "pulsante" | "istruzioni" | "nessuno";

function installWay(): Way {
  if (pending) {
    return "pulsante";
  }
  if (needsAppleInstall()) {
    return "istruzioni";
  }
  return "nessuno";
}

/** Pulsante di installazione; su iPhone e iPad, dove il browser non lo consente, spiega i passaggi. */
export function InstallApp() {
  const way = useSyncExternalStore<Way>(subscribe, installWay, () => "nessuno");

  async function install() {
    const event = pending;
    announce(null);
    await event?.prompt();
  }

  if (way === "pulsante") {
    return (
      <div className={styles.install}>
        <button type="button" className={styles.button} onClick={() => void install()}>Installa sul dispositivo</button>
        <p>Si apre come un&apos;app e tiene i preferiti anche senza rete.</p>
      </div>
    );
  }
  if (way === "istruzioni") {
    return (
      <details className={styles.install}>
        <summary className={styles.button}>Aggiungi alla schermata Home</summary>
        <p>In Safari tocca Condividi, poi “Aggiungi alla schermata Home”. Si apre come un&apos;app e tiene i preferiti anche senza rete.</p>
      </details>
    );
  }
  return null;
}
