import { ToolLinks } from "@/components/tools/ToolLinks";
import { cx } from "@/components/ui/cx";
import styles from "./Footer.module.css";
import { InstallApp } from "./InstallApp";
import { TransitionLink } from "./TransitionLink";
import { Wordmark } from "./Wordmark";

export function Footer() {
  return (
    <>
      <ToolLinks />
      <footer className={styles.footer}>
        <nav className={cx("display", styles.links)} aria-label="Fondo pagina">
          <TransitionLink href="/">Mappa 3D</TransitionLink>
          <TransitionLink href="/dove-scio">Dove scio?</TransitionLink>
          <TransitionLink href="/comprensori">Comprensori</TransitionLink>
          <TransitionLink href="/crediti">Fonti e crediti</TransitionLink>
        </nav>
        <div className={styles.note}>
          <Wordmark onDark />
          <InstallApp />
          <p>Sito indipendente, non collegato ai gestori degli impianti. I dati si aggiornano da soli ma possono essere in ritardo: prima di partire verifica con il comprensorio.</p>
          <p>Meteo e neve di <a href="https://open-meteo.com/">Open-Meteo.com</a>, licenza <a href="https://creativecommons.org/licenses/by/4.0/deed.it">CC BY 4.0</a>.</p>
          <nav className={styles.legal} aria-label="Regole del sito">
            <TransitionLink href="/privacy">Privacy</TransitionLink>
            <TransitionLink href="/note-legali">Note legali</TransitionLink>
          </nav>
        </div>
      </footer>
    </>
  );
}
