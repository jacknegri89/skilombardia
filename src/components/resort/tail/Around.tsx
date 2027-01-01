import Image from "next/image";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { dayPrice, formatEuro } from "@/data/skipass";
import type { Resort, ResortPhoto } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { widestWord } from "../shared/fit";
import { cssVars } from "../shared/theme";
import { distanceLabel, liftsLabel } from "../shared/text";
import styles from "./Around.module.css";

export interface AroundStop {
  resort: Resort;
  km: number;
  photo: ResortPhoto | null;
}

function summary({ km, lifts }: Resort): string {
  if (km) {
    return `${formatNumber(km.total)} km di piste`;
  }
  return `${lifts} ${liftsLabel(lifts)}`;
}

function Price({ slug }: { slug: string }) {
  const price = dayPrice(slug);
  if (price === null) {
    return null;
  }
  return <span>giornaliero {formatEuro(price)}</span>;
}

/** Tre comprensori vicini: ogni impaginato li mostra con la propria forma. */
export function Around({ stops }: { stops: readonly AroundStop[] }) {
  return (
    <section className={styles.section} aria-labelledby="titolo-dintorni">
      <h2 id="titolo-dintorni" className={`display ${styles.heading}`}>Qui vicino</h2>
      <ul className={styles.list}>
        {stops.map(({ resort, km, photo }) => (
          <li key={resort.slug}>
            <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.stop}>
              <span className={styles.media}>
                {photo && <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 48rem) 100vw, 33vw" />}
              </span>
              <span className={styles.text}>
                <strong style={cssVars({ "--parola": widestWord(resort.short, 100) })}>{resort.short}</strong>
                <span>a {distanceLabel(km)} in linea d&apos;aria</span>
                <span>{summary(resort)}</span>
                <Price slug={resort.slug} />
              </span>
            </TransitionLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
