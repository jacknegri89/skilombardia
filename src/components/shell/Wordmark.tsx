import { cx } from "@/components/ui/cx";
import mark from "@/data/brand.json";
import styles from "./Wordmark.module.css";

/** Una cima tagliata da una pista: la traccia disegna la S di SkiLombardia. */
function PeakMark({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 4 64 55" aria-hidden="true">
      <path className={styles.slope} d={mark.slope} />
      <path fill="currentColor" d={mark.shade} />
    </svg>
  );
}

export function Wordmark({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className={cx(styles.wordmark, onDark && styles.onDark)}>
      <PeakMark className={styles.mark} />
      <span className={styles.type}>
        <span className={styles.ski}>Ski</span>
        <span className={styles.region}>Lombardia</span>
      </span>
    </span>
  );
}
