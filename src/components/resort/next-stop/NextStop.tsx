import { TransitionLink } from "@/components/shell/TransitionLink";
import type { Resort } from "@/data/types";
import { Arrow } from "../shared/Arrow";
import { FittedTitle } from "../shared/FittedTitle";
import { InlineRidges } from "../shared/Relief";
import type { Palette } from "../layouts/assign";
import { cssVars } from "../shared/theme";
import styles from "./NextStop.module.css";

export function NextStop({ resort, palette, ridges }: { resort: Resort; palette: Palette; ridges: readonly string[] }) {
  return (
    <TransitionLink
      href={`/comprensori/${resort.slug}`}
      className={styles.link}
      style={cssVars({ "--campo": palette.tint, "--su-campo": palette.onTint })}
      aria-label={`Prossima tappa: ${resort.name}`}
    >
      <span className={styles.lead}>
        <span className={`script ${styles.script}`}>Prossima tappa</span>
        <span className={styles.arrow}>
          <Arrow direction="right" />
        </span>
      </span>
      <FittedTitle text={resort.short} maxHeight="58svh" />
      <InlineRidges ridges={ridges} className={styles.ridges} />
    </TransitionLink>
  );
}
