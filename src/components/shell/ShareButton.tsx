"use client";

import { useEffect, useState } from "react";
import { cx } from "@/components/ui/cx";
import styles from "./ShareButton.module.css";

const NOTICE_MS = 2400;

interface ShareButtonProps {
  title: string;
  /** Indirizzo da mandare, dalla radice del sito; senza, quello della pagina aperta. */
  path?: string;
  /** Messaggio che accompagna l'indirizzo. */
  text?: string;
  /** Testo visibile accanto all'icona. */
  label?: string;
  className?: string | undefined;
}

/** Pannello di condivisione del telefono; dove manca, copia l'indirizzo. */
export function ShareButton({ title, path, text, label, className }: ShareButtonProps) {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(""), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function share() {
    const { href } = new URL(path ?? window.location.href, window.location.href);
    const message: ShareData = { title, url: href };
    if (text) {
      message.text = text;
    }
    if ("share" in navigator) {
      try {
        await navigator.share(message);
        return;
      } catch (error) {
        // Chi chiude il pannello non vuole altro; per gli altri errori si prova a copiare.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(href);
      setNotice("Indirizzo copiato");
    } catch {
      setNotice("Copia non riuscita");
    }
  }

  return (
    <button type="button" className={cx(styles.share, className)} aria-label={label ?? `Condividi ${title}`} onClick={() => void share()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M6 12H4.5v8.5h15V12H18" /></svg>
      {label}
      <output className={styles.notice}>{notice}</output>
    </button>
  );
}
