import styles from "./Relief.module.css";
import { CONTOUR_SIZE, RIDGE_HEIGHT, RIDGE_WIDTH, type ReliefDrawing } from "./reliefFormat";

const CONTOURS_ID = "rilievo-curve";
const ridgeId = (index: number) => `rilievo-cresta-${index}`;

/** Tracciati del comprensorio definiti una volta sola e riusati con <use> nelle sezioni. */
export function ReliefSprite({ drawing }: { drawing: ReliefDrawing }) {
  return (
    <svg className={styles.sprite} aria-hidden="true" focusable="false">
      <defs>
        <path id={CONTOURS_ID} d={drawing.contours} />
        {drawing.ridges.map((ridge, index) => (
          <path key={ridgeId(index)} id={ridgeId(index)} d={ridge} />
        ))}
      </defs>
    </svg>
  );
}

export function Contours({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`${styles.contours} ${className}`}
      viewBox={`0 0 ${CONTOUR_SIZE} ${CONTOUR_SIZE}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <use href={`#${CONTOURS_ID}`} />
    </svg>
  );
}

const RIDGE_VIEWBOX = `0 0 ${RIDGE_WIDTH} ${RIDGE_HEIGHT}`;

/** Creste del comprensorio della pagina (dallo sprite). */
export function Ridges({ count, className = "" }: { count: number; className?: string }) {
  return (
    <svg className={`${styles.ridges} ${className}`} viewBox={RIDGE_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {Array.from({ length: count }, (_, index) => (
        <use key={ridgeId(index)} href={`#${ridgeId(index)}`} className={styles.ridge} data-layer={index + 4 - count} />
      ))}
    </svg>
  );
}

/** Creste di un altro comprensorio, con i tracciati in linea. */
export function InlineRidges({ ridges, className = "" }: { ridges: readonly string[]; className?: string }) {
  return (
    <svg className={`${styles.ridges} ${className}`} viewBox={RIDGE_VIEWBOX} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {ridges.map((ridge, index) => (
        <path key={ridge} d={ridge} className={styles.ridge} data-layer={index + 4 - ridges.length} />
      ))}
    </svg>
  );
}
