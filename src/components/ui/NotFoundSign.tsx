import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "./cx";
import styles from "./NotFoundSign.module.css";

export function NotFoundSign() {
  return (
    <div className={styles.page}>
      <h1 className={cx("display", styles.title)}>Fuori pista</h1>
      <p className={styles.text}>Questa pagina non esiste o ha cambiato indirizzo. Riparti dalla mappa o cerca il comprensorio nell&apos;elenco.</p>
      <div className={styles.links}>
        <TransitionLink href="/">Apri la mappa 3D</TransitionLink>
        <TransitionLink href="/comprensori">Vedi i comprensori</TransitionLink>
      </div>
    </div>
  );
}
