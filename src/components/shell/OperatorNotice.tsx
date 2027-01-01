"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { getResort } from "@/data/resorts";
import { PROBLEM_TEXT, problemsKey } from "@/lib/openings";
import { useExperience, usePreferences } from "@/store/experience";
import { useOpenings } from "@/store/openings";
import styles from "./Notices.module.css";
import { TransitionLink } from "./TransitionLink";

const SHOWN = 3;

/** Per chi cura il sito: dice quali gestori non si leggono più. Si attiva in /stato. */
export function OperatorNotice() {
  const pathname = usePathname();
  const busy = useExperience((state) => state.phase !== "map" || state.selected !== null || state.tour !== null);
  const watch = usePreferences((state) => state.watchOperators);
  const seen = usePreferences((state) => state.problemsSeen);
  const dismiss = usePreferences((state) => state.dismissProblems);
  const data = useOpenings((state) => state.data);
  const load = useOpenings((state) => state.load);

  useEffect(() => {
    if (watch) {
      void load();
    }
  }, [watch, load, pathname]);

  const problems = Object.entries(data?.problems ?? {});
  const key = problemsKey(data?.problems ?? {});
  if (!watch || problems.length === 0 || key === seen || pathname === "/stato" || (pathname === "/" && busy)) {
    return null;
  }
  return (
    <aside className={styles.snow} aria-label="Gestori da sistemare">
      <h2>Aperture da sistemare</h2>
      <ul className={styles.problems}>
        {problems.slice(0, SHOWN).map(([slug, problem]) => <li key={slug}><b>{getResort(slug)?.short}</b>: {PROBLEM_TEXT[problem]}</li>)}
      </ul>
      <TransitionLink href="/stato" className={styles.all}>Vedi lo stato delle letture</TransitionLink>
      <button type="button" className={styles.close} aria-label="Chiudi l'avviso sui gestori" onClick={() => dismiss(key)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </aside>
  );
}
