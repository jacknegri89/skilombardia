"use client";

import { getResort } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import { formatDate } from "@/lib/format";
import { readTime, type Count, type Opening, type Place } from "@/lib/openings";
import { useOpenings } from "@/store/openings";
import styles from "./OpenToday.module.css";

/** Una tacca per impianto o pista: piena se aperta. */
function Tally({ label, count }: { label: string; count: Count }) {
  return (
    <div className={styles.tally}>
      <dt>{label}</dt>
      <dd>
        <span className={styles.count}><b>{count.open}</b> su {count.total}</span>
        <span className={styles.marks} aria-hidden="true">
          {Array.from({ length: count.total }, (_, i) => <i key={i} data-open={i < count.open || undefined} />)}
        </span>
      </dd>
    </div>
  );
}

const LIFT_STATES = ["chiuso", "aperto"];
const SLOPE_STATES = ["chiusa", "aperta"];

function Places({ title, list, total, states }: { title: string; list: Place[]; total: number; states: string[] }) {
  if (list.length === 0) {
    return null;
  }
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {list.map(({ name, open }, i) => (
          <li key={`${name}-${i}`} data-open={open || undefined}>{name}<span>{states[Number(open)]}</span></li>
        ))}
      </ul>
      {list.length < total && <p>Il gestore scrive il nome solo di ciò che è aperto.</p>}
    </div>
  );
}

function Details({ opening }: { opening: Opening }) {
  const { lifts, slopes, liftList, slopeList } = opening;
  if (liftList.length + slopeList.length === 0) {
    return null;
  }
  return (
    <details className={styles.details}>
      <summary>Uno per uno</summary>
      <div className={styles.lists}>
        <Places title="Impianti" list={liftList} total={lifts?.total ?? 0} states={LIFT_STATES} />
        <Places title="Piste" list={slopeList} total={slopes?.total ?? 0} states={SLOPE_STATES} />
      </div>
    </details>
  );
}

function Missing({ slug, text }: { slug: string; text: string }) {
  const { statusUrl, website } = getSkipass(slug);
  const link = statusUrl ?? website;
  return (
    <p className={styles.note}>
      {text}
      {link && <> <a href={link} target="_blank" rel="noopener noreferrer">Guarda sul suo sito<span className="sr-only"> (nuova scheda)</span></a></>}
    </p>
  );
}

function Body({ slug }: { slug: string }) {
  const data = useOpenings((state) => state.data);
  const status = useOpenings((state) => state.status);
  if (!data && status === "error") {
    return <Missing slug={slug} text="Le aperture adesso non si leggono." />;
  }
  if (!data) {
    return <p className={styles.note}>Leggo le aperture dal gestore…</p>;
  }
  const opening = data.resorts[slug];
  if (opening === undefined) {
    return <Missing slug={slug} text="Il gestore non pubblica le aperture del giorno in una forma che il sito possa leggere." />;
  }
  if (opening === null) {
    return <Missing slug={slug} text="La pagina del gestore in questo momento non risponde." />;
  }
  const { lifts, slopes, declared, source, read } = opening;
  return (
    <>
      <dl className={styles.tallies}>
        {lifts && <Tally label="Impianti aperti" count={lifts} />}
        {slopes && <Tally label="Piste aperte" count={slopes} />}
      </dl>
      <Details opening={opening} />
      <p className={styles.note}>
        Letto alle {readTime(read)} dal <a href={source} target="_blank" rel="noopener noreferrer">sito del gestore<span className="sr-only"> (nuova scheda)</span></a>
        {declared && <>, che indica come ultimo aggiornamento il {formatDate(declared)}</>}.
      </p>
    </>
  );
}

/** Impianti e piste aperti, come li pubblica il gestore. Chi è fermo o scia solo d'estate non ha un "oggi" da mostrare. */
export function OpenToday({ slug }: { slug: string }) {
  if (getResort(slug)?.status !== "attivo") {
    return null;
  }
  return <div className={styles.open}><Body slug={slug} /></div>;
}
