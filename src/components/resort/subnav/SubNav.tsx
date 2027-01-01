"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { TransitionLink } from "@/components/shell/TransitionLink";
import type { ResortPhoto } from "@/data/types";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { SECTIONS, SHORT_SECTIONS, type SectionId } from "../shared/sections";
import styles from "./SubNav.module.css";

interface SubNavProps {
  slug: string;
  name: string;
  photo: ResortPhoto | undefined;
  /** Nell'ordine in cui compaiono nella pagina. */
  sections: readonly SectionId[];
}

/** Posizione sulla linea: le tappe sono equidistanti anche se le sezioni hanno altezze diverse. */
function lineProgress(scroll: number, offsets: readonly number[]): number {
  const last = offsets.length - 1;
  for (let index = last; index >= 0; index -= 1) {
    const start = offsets[index] ?? 0;
    if (scroll < start) {
      continue;
    }
    const end = offsets[index + 1];
    if (end === undefined || end <= start) {
      return 1;
    }
    return (index + (scroll - start) / (end - start)) / last;
  }
  return 0;
}

export function SubNav({ slug, name, photo, sections }: SubNavProps) {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const fills = gsap.utils.toArray<HTMLElement>("[data-fill]", root.current);
      let offsets: number[] = [];

      const update = () => {
        const scroll = window.scrollY;
        const progress = lineProgress(scroll + 2, offsets);
        gsap.set(fills, { scaleX: progress });
        setVisible(scroll > window.innerHeight * 0.85);
        // Una sezione è quella attuale quando occupa la parte alta dello schermo, non solo quando tocca il bordo.
        const reading = lineProgress(scroll + window.innerHeight * 0.3, offsets);
        setActive(Math.floor(reading * (sections.length - 1) + 0.001));
      };
      const measure = () => {
        offsets = sections.map((id) => {
          const section = document.getElementById(id);
          if (!section) {
            return Number.POSITIVE_INFINITY;
          }
          return section.getBoundingClientRect().top + window.scrollY;
        });
        update();
      };

      ScrollTrigger.create({ start: 0, end: "max", onUpdate: update });
      // "refresh" arriva dopo il ricalcolo di tutti i pin: solo allora le posizioni sono definitive.
      ScrollTrigger.addEventListener("refresh", measure);
      // Meteo, webcam e modello arrivano dopo e allungano la pagina: le posizioni vanno riprese.
      const resized = new ResizeObserver(measure);
      resized.observe(document.body);
      return () => {
        resized.disconnect();
        ScrollTrigger.removeEventListener("refresh", measure);
      };
    },
    { scope: root, dependencies: [sections] },
  );

  // Sul telefono le voci scorrono di lato: quella attiva resta in vista.
  useEffect(() => {
    const track = list.current;
    const item = track?.children[active] as HTMLElement | undefined;
    if (track && item && track.scrollWidth > track.clientWidth) {
      track.scrollTo({ left: item.offsetLeft - track.clientWidth / 2 + item.offsetWidth / 2, behavior: "smooth" });
    }
  }, [active]);

  return (
    <nav ref={root} className={styles.nav} data-visible={visible} inert={!visible} aria-label={`Sezioni di ${name}`}>
      <div className={styles.place}>
        {photo && <Image src={photo.src} alt="" width={56} height={56} sizes="56px" className={styles.thumb} />}
        <p className={styles.label}>
          <span className={styles.hint}>Stai esplorando</span>
          <span className={`display ${styles.name}`}>{name}</span>
        </p>
      </div>
      <div className={styles.track}>
        <span className={styles.line} />
        <span className={styles.fill} data-fill />
        <ol ref={list} className={styles.nodes}>
          {sections.map((id, index) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={styles.node}
                data-passed={index <= active}
                aria-current={index === active && "location"}
              >
                <span className={styles.dot} />
                <span className={styles.long}>{SECTIONS[id]}</span>
                <span className={styles.short}>{SHORT_SECTIONS[id]}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <FavouriteButton slug={slug} className={styles.star} />
      <TransitionLink href="/" className={styles.map}>
        Torna alla mappa
      </TransitionLink>
      <span className={styles.bar} data-fill />
    </nav>
  );
}
