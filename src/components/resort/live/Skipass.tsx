import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { buyLink, formatEuro, getSkipass } from "@/data/skipass";
import { SEASON } from "@/data/resorts";
import type { Resort } from "@/data/types";
import { formatDate } from "@/lib/format";
import { directions } from "@/lib/maps";
import styles from "./Live.module.css";

/** Listino del gestore e passaggio diretto alla sua cassa online. */
export function Skipass({ resort, className }: { resort: Resort; className?: string }) {
  const { prices, season, dynamic, note, statusUrl, website, pricesSource, checked } = getSkipass(resort.slug);
  const buy = buyLink(resort.slug);
  const [first, ...others] = prices.toSorted((a, b) => Number(b.kind === "giornaliero") - Number(a.kind === "giornaliero"));
  return (
    <div className={cx(styles.skipass, className)}>
      {first && (
        <div className={styles.mainPrice}>
          <strong className="display">{formatEuro(first.euro)}</strong>
          <span>{first.label}</span>
        </div>
      )}
      {!first && <p className={styles.noPrice}>Nessun listino {SEASON} pubblicato</p>}
      {others.length > 0 && (
        <ul className={styles.prices}>
          {others.map(({ label, euro }) => (
            <li key={label}><span>{label}</span><b>{formatEuro(euro)}</b></li>
          ))}
        </ul>
      )}
      <div className={styles.links}>
        {buy && <a href={buy.href} target="_blank" rel="noopener noreferrer" className={styles.buy}>{buy.label}<span className="sr-only"> di {resort.short} (nuova scheda)</span></a>}
        {statusUrl && <a href={statusUrl} target="_blank" rel="noopener noreferrer">Aperture sul sito del gestore</a>}
        {!statusUrl && website && <a href={website} target="_blank" rel="noopener noreferrer">Sito del gestore</a>}
        <a href={directions(resort.base)} target="_blank" rel="noopener noreferrer">Come arrivare</a>
        {prices.some(({ kind }) => kind === "stagionale") && <TransitionLink href="/stagionale">Conviene lo stagionale?</TransitionLink>}
        {resort.status === "attivo" && <TransitionLink href={`/uscita#dove=${resort.slug}`}>Invita gli amici</TransitionLink>}
      </div>
      <div className={styles.notes}>
        {dynamic && !note && <p>Online il prezzo cambia di giorno in giorno: questo è il listino.</p>}
        {note && <p>{note}</p>}
        {first && <p>Listino {season}{pricesSource && <>, <a href={pricesSource} target="_blank" rel="noopener noreferrer">fonte</a></>}{checked && `, controllato il ${formatDate(checked)}`}.</p>}
      </div>
    </div>
  );
}
