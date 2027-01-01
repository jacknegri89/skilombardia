"use client";

import { useRef, type ReactNode } from "react";
import { ModelStage, createControls } from "@/experience/model/ModelStage";
import type { ModelControls } from "@/experience/model/ModelScene";
import type { Look } from "@/experience/model/mountainMaterial";
import { formatNumber } from "@/lib/format";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { Palette } from "../assign";
import styles from "./FlightHero.module.css";

interface FlightHeroProps {
  slug: string;
  name: string;
  look: Look;
  palette: Palette;
  title: ReactNode;
  chapters: { key: string; node: ReactNode }[];
  top: number;
  base: number;
  className?: string;
}

const TITLE_END = 0.07;
const CHAPTERS_START = 0.13;
const CHAPTERS_END = 0.9;

/** Lo scorrimento della pagina porta la camera dalla cima alla base, dietro lo sciatore. */
export function FlightHero({ slug, name, look, palette, title, chapters, top, base, className }: FlightHeroProps) {
  const root = useRef<HTMLElement>(null);
  const controls = useRef<ModelControls>(createControls(0.34));
  const altitude = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia(root);
      media.add(MOTION_OK, () => {
        const panels = gsap.utils.toArray<HTMLElement>("[data-chapter]");
        const span = (CHAPTERS_END - CHAPTERS_START) / panels.length;
        gsap.set(panels, { autoAlpha: 0 });
        const timeline = gsap.timeline({ defaults: { ease: "none" }, paused: true });
        timeline.to("[data-flight=title]", { autoAlpha: 0, y: -70, duration: TITLE_END }, 0.015);
        timeline.fromTo("[data-flight=scrim]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, TITLE_END);
        timeline.to("[data-flight=scrim]", { autoAlpha: 0, duration: 0.05 }, CHAPTERS_END);
        timeline.fromTo("[data-flight=gauge]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, TITLE_END);
        timeline.to("[data-flight=gauge]", { autoAlpha: 0, duration: 0.05 }, CHAPTERS_END);
        timeline.fromTo("[data-flight=needle]", { yPercent: 0, y: 0 }, { y: () => gaugeHeight(root.current), duration: 0.76 }, 0.14);
        panels.forEach((panel, i) => {
          const from = CHAPTERS_START + span * i;
          timeline.fromTo(panel, { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: span * 0.24, ease: "power2.out" }, from);
          timeline.to(panel, { autoAlpha: 0, y: -60, duration: span * 0.2, ease: "power2.in" }, from + span * 0.8);
        });
        timeline.set({}, {}, 1);
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          animation: timeline,
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: ({ progress }) => {
            controls.current.progress = progress;
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="benvenuti" className={`${styles.flight} ${className ?? ""}`} aria-label={`Discesa di ${name}`}>
      <div className={styles.screen}>
        <ModelStage slug={slug} name={name} view="volo" look={look} inks={palette} controls={controls} readout={altitude} className={styles.model} />
        <div className={styles.scrim} data-flight="scrim" />
        <div className={styles.title} data-flight="title">{title}</div>
        <div className={styles.gauge} data-flight="gauge" aria-hidden="true">
          <span className={styles.end}>{formatNumber(top)}</span>
          <span className={styles.scale} data-scale>
            <span className={styles.needle} data-flight="needle">
              <span><span ref={altitude}>{formatNumber(top)}</span> m</span>
            </span>
          </span>
          <span className={styles.end}>{formatNumber(base)}</span>
        </div>
        <div className={styles.chapters}>
          {chapters.map(({ key, node }) => <div key={key} className={styles.chapter} data-chapter>{node}</div>)}
        </div>
      </div>
    </section>
  );
}

function gaugeHeight(root: HTMLElement | null): number {
  return root?.querySelector("[data-scale]")?.clientHeight ?? 0;
}
