import type { Metadata } from "next";
import { Footer } from "@/components/shell/Footer";
import { TransitionLink } from "@/components/shell/TransitionLink";
import styles from "./page.module.css";
import { Retry } from "./Retry";

export const metadata: Metadata = { title: "Sei offline", robots: { index: false } };

/** La mostra il service worker al posto di una pagina mai aperta con la rete. */
export default function OfflinePage() {
  return (
    <>
      <div className={styles.page}>
        <h1 className={`display ${styles.title}`}>Sei offline</h1>
        <p>Questa pagina non è ancora salvata sul dispositivo. Le schede dei tuoi preferiti e quelle che hai già aperto funzionano anche senza rete, con l&apos;ultima neve letta.</p>
        <Retry />
        <TransitionLink href="/preferiti">Apri i preferiti</TransitionLink>
        <TransitionLink href="/comprensori">Apri l&apos;elenco</TransitionLink>
      </div>
      <Footer />
    </>
  );
}
