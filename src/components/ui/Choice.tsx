import type { ReactNode } from "react";
import styles from "./Choice.module.css";

interface ChoiceProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

/** Menu a tendina dentro una frase: sembra una parola sottolineata. */
export function Choice({ label, value, onChange, children }: ChoiceProps) {
  return (
    <span className={styles.choice}>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
    </span>
  );
}
