"use client";

import { useRef } from "react";
import { formatNumber } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cssVars } from "../shared/theme";
import styles from "./ProfileChart.module.css";
import type { Profile } from "./profile";

interface ProfileChartProps {
  profile: Profile;
  max: number;
  min: number;
}

const WIDTH = 1000;
const HEIGHT = 300;

function dropAt(points: Profile["points"], distance: number): number {
  const index = points.findIndex(([position]) => position >= distance);
  const next = points[index] ?? points.at(-1);
  const previous = points[index - 1] ?? next;
  if (!next || !previous || next[0] === previous[0]) {
    return next?.[1] ?? 0;
  }
  const t = (distance - previous[0]) / (next[0] - previous[0]);
  return previous[1] + (next[1] - previous[1]) * t;
}

export function ProfileChart({ profile, max, min }: ProfileChartProps) {
  const root = useRef<HTMLElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const { points, ticks, lengthKm } = profile;
  const line = `M${points.map(([x, y]) => `${Math.round(x * WIDTH)} ${Math.round(y * HEIGHT)}`).join("L")}`;

  useGSAP(
    () => {
      const mm = gsap.matchMedia(root);
      mm.add(MOTION_OK, () => {
        const area = plot.current;
        const marker = dot.current;
        if (!area || !marker) {
          return;
        }
        const state = { progress: 0 };
        const moveDot = () => {
          const x = state.progress * area.clientWidth;
          const y = dropAt(points, state.progress) * area.clientHeight;
          marker.style.transform = `translate(${x}px, ${y}px)`;
        };
        /*
         * La quota è una funzione della distanza, quindi scoprire il tracciato da sinistra
         * equivale a disegnarlo. Finestra e contenuto scorrono in senso opposto: solo transform.
         */
        gsap
          .timeline({
            defaults: { ease: "none", duration: 1 },
            scrollTrigger: {
              trigger: area,
              start: "top 78%",
              end: "bottom 55%",
              scrub: 0.4,
              invalidateOnRefresh: true,
              onRefresh: moveDot,
            },
          })
          .fromTo("[data-profile=window]", { xPercent: -100 }, { xPercent: 0 }, 0)
          .fromTo("[data-profile=drawing]", { xPercent: 100 }, { xPercent: 0 }, 0)
          .fromTo(state, { progress: 0 }, { progress: 1, onUpdate: moveDot }, 0);
      });
    },
    { scope: root },
  );

  return (
    <figure ref={root} className={styles.figure}>
      <div className={styles.chart}>
        <p className={`${styles.label} ${styles.top}`}>
          <span>Cima</span> <strong className="display">{formatNumber(max)} m</strong>
        </p>
        <div ref={plot} className={styles.plot} aria-hidden="true">
          {ticks.map(({ elevation, drop }) => (
            <span key={elevation} className={styles.tick} style={cssVars({ "--y": `${drop * 100}%` })}>
              <span>{formatNumber(elevation)}</span>
            </span>
          ))}
          <div className={styles.window} data-profile="window">
            <svg className={styles.drawing} data-profile="drawing" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path className={styles.ground} d={`${line}L${WIDTH} ${HEIGHT + 60}L0 ${HEIGHT + 60}Z`} />
              <path className={styles.line} d={line} />
            </svg>
          </div>
          <span ref={dot} className={styles.dot} />
        </div>
        <p className={`${styles.label} ${styles.bottom}`}>
          <span>Base</span> <strong className="display">{formatNumber(min)} m</strong>
        </p>
      </div>
      <figcaption className={styles.caption}>
        Una linea di {formatNumber(lengthKm)} km dalla cima alla base, tracciata sul rilievo reale. Le altezze sono accentuate per
        leggere meglio i cambi di pendenza; cima e base riportano le quote ufficiali.
      </figcaption>
    </figure>
  );
}
