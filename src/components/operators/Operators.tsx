"use client";

import { useEffect } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { getResort } from "@/data/resorts";
import { getSkipass } from "@/data/skipass";
import { openText, PROBLEM_TEXT, readTime, type OpeningsData } from "@/lib/openings";
import { usePreferences } from "@/store/experience";
import { useOpenings } from "@/store/openings";
import styles from "./Operators.module.css";

function summary(total: number, broken: number): string {
  if (broken === 0) {
    return `Tutti e ${total} i gestori si leggono.`;
  }
  if (broken === 1) {
    return `Un gestore su ${total} è da sistemare.`;
  }
  return `${broken} gestori su ${total} sono da sistemare.`;
}

function Row({ slug, data }: { slug: string; data: OpeningsData }) {
  const opening = data.resorts[slug];
  const problem = data.problems[slug];
  const page = opening?.source ?? getSkipass(slug).statusUrl;
  return (
    <li data-broken={problem !== undefined}>
      <TransitionLink href={`/comprensori/${slug}`} className={styles.name}>{getResort(slug)?.short}</TransitionLink>
      <span>
        {problem && <strong>Da sistemare: {PROBLEM_TEXT[problem]}. </strong>}
        {opening && `${openText(opening)}, letto alle ${readTime(opening.read)}`}
      </span>
      {page && <a href={page} target="_blank" rel="noopener noreferrer">Pagina letta<span className="sr-only"> di {getResort(slug)?.short} (nuova scheda)</span></a>}
    </li>
  );
}

export function Operators() {
  const data = useOpenings((state) => state.data);
  const status = useOpenings((state) => state.status);
  const load = useOpenings((state) => state.load);
  const watch = usePreferences((state) => state.watchOperators);
  const setWatch = usePreferences((state) => state.setWatchOperators);
  useEffect(() => {
    void load();
  }, [load]);

  const problems = data?.problems ?? {};
  const slugs = Object.keys(data?.resorts ?? {}).toSorted((a, b) => Number(b in problems) - Number(a in problems));

  return (
    <div className={styles.page}>
      <h1 className={cx("display", styles.title)}>Stato delle letture</h1>
      <p className={styles.lead}>Impianti e piste aperti arrivano dalle pagine dei gestori. Quando una pagina cambia, la lettura si interrompe: qui si vede quale.</p>
      <label className={styles.watch}>
        <input type="checkbox" checked={watch} onChange={(event) => setWatch(event.target.checked)} />
        <span><b>Avvisami in questo browser</b> Quando apri SkiLombardia e un gestore non si legge, compare un avviso.</span>
      </label>
      <section aria-live="polite" aria-busy={status === "loading"} className={styles.list}>
        {!data && status !== "error" && <p>Leggo le pagine dei gestori…</p>}
        {!data && status === "error" && <p>Le letture non rispondono. <button type="button" onClick={() => void load()}>Riprova</button></p>}
        {data && (
          <>
            <h2>{summary(slugs.length, Object.keys(problems).length)}</h2>
            <ul>{slugs.map((slug) => <Row key={slug} slug={slug} data={data} />)}</ul>
          </>
        )}
      </section>
    </div>
  );
}
