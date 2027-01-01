import styles from "./FittedTitle.module.css";
import { fitLines, splitTitle, trackingFor } from "./fit";
import { cssVars } from "./theme";

interface FittedTitleProps {
  text: string;
  /** Altezza massima dell'intero titolo, per esempio "46svh". */
  maxHeight?: string;
  className?: string;
}

/** Ogni riga usa la larghezza variabile del font per riempire la stessa giustezza, come una targa smaltata. */
export function FittedTitle({ text, maxHeight = "60svh", className = "" }: FittedTitleProps) {
  const lines = splitTitle(text);
  const small = fitLines(lines, 5);
  const large = fitLines(lines, 7);
  return (
    <span className={`${styles.box} ${className}`}>
      <span
        className={`display ${styles.title}`}
        style={cssVars({ "--em-s": small.width, "--em-l": large.width, "--righe": lines.length, "--alto": maxHeight })}
      >
        {lines.map((line, index) => (
          <span key={line} className={styles.mask}>
            <span
              className={styles.line}
              style={cssVars({
                "--w-s": `${small.stretches[index]}%`,
                "--w-l": `${large.stretches[index]}%`,
                "--t-s": `${trackingFor(small.stretches[index] ?? 100)}em`,
                "--t-l": `${trackingFor(large.stretches[index] ?? 100)}em`,
                "--i": index,
              })}
            >
              {line}{" "}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
