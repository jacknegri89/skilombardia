"use client";

import { useEffect } from "react";
import { useOnline } from "@/components/shell/OfflineNotice";
import styles from "./page.module.css";

/** Pagina chiesta senza rete (vedi public/sw.js). Accetta solo percorsi di questo sito. */
function requestedPath(): string {
  const wanted = new URL(new URLSearchParams(window.location.search).get("pagina") ?? "/", window.location.origin);
  if (wanted.origin !== window.location.origin || wanted.pathname === "/offline") {
    return "/";
  }
  return wanted.pathname;
}

export function Retry() {
  const online = useOnline();

  useEffect(() => {
    // Al ritorno della rete porta da solo alla pagina chiesta; chi apre /offline a mano resta qui.
    const resume = () => window.location.replace(requestedPath());
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, []);

  return (
    <button type="button" className={styles.main} onClick={() => window.location.assign(requestedPath())}>
      {(online && "Apri la pagina") || "Riprova"}
    </button>
  );
}
