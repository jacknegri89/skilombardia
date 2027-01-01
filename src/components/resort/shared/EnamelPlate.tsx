import styles from "./EnamelPlate.module.css";

export type PlateShape = "tondo" | "targa" | "freccia" | "scudo";

const OUTLINES: Record<PlateShape, { outer: string; inner: string }> = {
  tondo: {
    outer: "M100 2a98 98 0 1 1 0 196a98 98 0 1 1 0-196Z",
    inner: "M100 12a88 88 0 1 1 0 176a88 88 0 1 1 0-176Z",
  },
  targa: {
    outer: "M16 32H184Q198 32 198 46V154Q198 168 184 168H16Q2 168 2 154V46Q2 32 16 32Z",
    inner: "M20 41H180Q189 41 189 50V150Q189 159 180 159H20Q11 159 11 150V50Q11 41 20 41Z",
  },
  freccia: {
    outer: "M18 2H182Q194 2 194 14V132L100 198L6 132V14Q6 2 18 2Z",
    inner: "M22 11H178Q185 11 185 18V127L100 187L15 127V18Q15 11 22 11Z",
  },
  scudo: {
    outer: "M100 2L190 44V156L100 198L10 156V44Z",
    inner: "M100 13L180 50V150L100 187L20 150V50Z",
  },
};

interface EnamelPlateProps {
  shape: PlateShape;
  tone: "lago" | "inchiostro" | "larice" | "neve";
  value: string;
  label: string;
}

/** Targa smaltata con filetto interno e due viti. */
export function EnamelPlate({ shape, tone, value, label }: EnamelPlateProps) {
  const { outer, inner } = OUTLINES[shape];
  return (
    <div className={styles.plate} data-tone={tone} data-shape={shape}>
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <path className={styles.body} d={outer} />
        <path className={styles.rule} d={inner} />
      </svg>
      <p className={styles.text}>
        <strong className={`display ${styles.value}`} data-long={value.length > 4}>{value}</strong>{" "}
        <span className={styles.label}>{label}</span>
      </p>
    </div>
  );
}
