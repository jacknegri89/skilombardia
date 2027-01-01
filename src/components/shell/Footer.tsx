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
          <p>Sito indipendente, non collegato ai gestori degli impianti. Dati raccolti il 31 dicembre 2026: prima di partire verifica aperture e quote con il comprensorio.</p>
        </div>
      </footer>
    </>
  );
}
