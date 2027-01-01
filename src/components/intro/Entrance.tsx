"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { prefersReducedMotion } from "@/components/ui/useMediaQuery";
import mark from "@/data/brand.json";
import { resorts } from "@/data/resorts";
import { gsap, useGSAP } from "@/lib/gsap";
import type { MeteoData } from "@/lib/meteo";
import { useExperience } from "@/store/experience";
import { useMeteo } from "@/store/meteo";
import styles from "./Entrance.module.css";

/** Durata minima della corsa da 0 a 100, anche con la cache calda. */
const FULL_RUN_SECONDS = 1.6;
const SNOWIEST = 3;
/** Quota della cima e della base nel disegno del marchio. */
const SUMMIT = 4;
const FOOT = 59;

function snowiest({ resorts: readings }: MeteoData) {
  return resorts
    // Solo dove si scia in questa stagione: lo Stelvio apre d'estate, altri sono fermi.
    .filter(({ status }) => status === "attivo")
    .flatMap(({ slug, short }) => {
      const reading = readings[slug];
      if (!reading) {
        return [];
      }
      return [{ slug, name: short, cm: Math.round(reading.depthTop) }];
    })
    .sort((a, b) => b.cm - a.cm)
    .slice(0, SNOWIEST);
}

export function Entrance() {
  const pathname = usePathname();
  const phase = useExperience((state) => state.phase);
  const [leaving, setLeaving] = useState(false);
  if (pathname !== "/" || (phase === "map" && !leaving)) {
    return null;
  }
  return <EntranceScreen onLeaving={setLeaving} />;
}

function EntranceScreen({ onLeaving }: { onLeaving: (leaving: boolean) => void }) {
  const phase = useExperience((state) => state.phase);
  const progress = useExperience((state) => state.progress);
  const setPhase = useExperience((state) => state.setPhase);
  const root = useRef<HTMLElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const untouched = useRef<SVGRectElement>(null);
  const shown = useRef({ value: 0 });
  const ready = phase !== "loading";

  useEffect(() => () => onLeaving(false), [onLeaving]);

  const { contextSafe } = useGSAP(
    () => {
      if (ready) {
        return;
      }
      const render = () => {
        const { value } = shown.current;
        if (number.current) {
          number.current.textContent = String(Math.round(value));
        }
        gsap.set(bar.current, { scaleX: value / 100 });
        // La pista si apre dalla cima alla base insieme al caricamento.
        untouched.current?.setAttribute("y", String(SUMMIT + (FOOT - SUMMIT) * (value / 100)));
      };
      render();
      const target = Math.max(shown.current.value, Math.min(100, progress));
      gsap.to(shown.current, {
        value: target,
        duration: Math.max(0.3, ((target - shown.current.value) / 100) * FULL_RUN_SECONDS),
        ease: "power1.out",
        overwrite: true,
        onUpdate: render,
        onComplete: () => {
          if (target >= 100) {
            setPhase("intro");
          }
        },
      });
    },
    { scope: root, dependencies: [progress, ready] },
  );

  function enter(slug: string | null) {
    if (phase !== "intro") {
      return;
    }
    onLeaving(true);
    setPhase("map");
    if (slug) {
      useExperience.getState().select(slug);
    } else {
      document.getElementById("contenuto")?.focus({ preventScroll: true });
    }
    contextSafe(leave)();
  }

  function leave() {
    const finish = () => onLeaving(false);
    if (prefersReducedMotion()) {
      gsap.to(root.current, { opacity: 0, duration: 0.25, ease: "none", onComplete: finish });
      return;
    }
    // Il cumulo scivola a valle e lascia la mappa, che intanto prende la camera.
    gsap.to("[data-bank]", { yPercent: 135, duration: 0.85, ease: "power3.in", onComplete: finish });
  }

  return (
    <section ref={root} className={styles.entrance} data-ready={ready} data-leaving={phase === "map"} aria-label="Benvenuto">
      <picture className={styles.poster}>
        <source media="(max-width: 47.5rem)" srcSet="/intro/alta.webp" />
        <img src="/intro/larga.webp" alt="" fetchPriority="high" />
      </picture>

      <div className={styles.bank} data-bank>
        <svg className={styles.edge} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 91V30C70 44 140 66 230 64C370 61 450 14 620 12C800 10 880 58 1040 58C1200 58 1290 20 1440 8V91Z" />
        </svg>

        <div className={styles.content}>
          <div className={styles.lockup}>
            <svg className={styles.mark} viewBox="-3 0 70 62" aria-hidden="true">
              <path className={styles.halo} d="M1 58L36 5L63 58Z" />
              <path className={styles.slope} d={mark.slope} />
              <path className={styles.shade} d={mark.shade} />
              <clipPath id="pista-chiusa">
                <rect ref={untouched} x="0" y={SUMMIT} width="64" height={FOOT} />
              </clipPath>
              <path className={styles.shade} d="M1 58L36 5L63 58Z" clipPath="url(#pista-chiusa)" data-untouched />
            </svg>
            <p className={styles.name}>
              <span className={styles.ski}>Ski</span>
              <span className={styles.region}>Lombardia</span>
            </p>
          </div>

          <Snowiest ready={phase === "intro"} onPick={enter} />

          <div className={styles.actions}>
            <button type="button" className={styles.open} disabled={phase !== "intro"} onClick={() => enter(null)}>
              <span ref={bar} className={styles.bar} aria-hidden="true" />
              <span className={styles.label}>
                {!ready && <>Carico la mappa <span ref={number}>0</span>%</>}
                {ready && "Apri la mappa 3D"}
              </span>
            </button>
            <TransitionLink href="/comprensori" className={styles.list}>Vedi l&apos;elenco dei {resorts.length}</TransitionLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function Snowiest({ ready, onPick }: { ready: boolean; onPick: (slug: string) => void }) {
  const data = useMeteo((state) => state.data);
  const status = useMeteo((state) => state.status);

  return (
    <div className={styles.snow}>
      <h2 className={styles.snowTitle}>Dove c&apos;è più neve in cima</h2>
      {!data && status === "error" && <p className={styles.snowNote}>I dati della neve non rispondono. Li ritrovi più tardi sulla mappa.</p>}
      {!data && status !== "error" && <p className={styles.snowNote}>Leggo la neve in quota…</p>}
      {data && (
        <ol className={styles.rows}>
          {snowiest(data).map(({ slug, name, cm }) => (
            <li key={slug}>
              <button type="button" className={styles.row} disabled={!ready} onClick={() => onPick(slug)}>
                <span>{name}</span> <strong>{cm} cm</strong>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
