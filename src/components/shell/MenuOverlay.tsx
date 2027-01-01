"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { TOOLS } from "@/components/tools/ToolLinks";
import { cx } from "@/components/ui/cx";
import { Overlay } from "@/components/ui/Overlay";
import photos from "@/data/photos.json";
import { detourResorts, mainResorts } from "@/data/resorts";
import type { PhotoMap, Resort } from "@/data/types";
import { formatNumber } from "@/lib/format";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import { useExperience } from "@/store/experience";
import { groupByProvince } from "./provinces";
import styles from "./MenuOverlay.module.css";
import { TransitionLink } from "./TransitionLink";

const photoMap = photos as PhotoMap;
const detourGroups = groupByProvince(detourResorts);

function describe({ area, km }: Resort): string {
  if (!km) {
    return area;
  }
  return `${area}, ${formatNumber(km.total)} km`;
}

function Covers({ slugs }: { slugs: readonly string[] }) {
  return (
    <div className={styles.covers} aria-hidden="true">
      {slugs.map((slug) => {
        const photo = photoMap[slug]?.[0];
        return (
          <div key={slug} className={styles.cover}>
            {photo && <Image src={photo.src} alt="" fill sizes="100vw" />}
          </div>
        );
      })}
    </div>
  );
}

export function MenuOverlay() {
  const open = useExperience((state) => state.menuOpen);
  const setMenuOpen = useExperience((state) => state.setMenuOpen);
  /** Ultime due copertine: la nuova appare sopra la precedente. */
  const [covers, setCovers] = useState<readonly string[]>([]);

  function show(slug: string) {
    if (!photoMap[slug]?.[0]) {
      return;
    }
    setCovers((current) => [...current.filter((item) => item !== slug), slug].slice(-2));
  }

  return (
    <Overlay open={open} onClose={() => setMenuOpen(false)} label="Comprensori" className={styles.panel} backdrop={<Covers slugs={covers} />}>
      <MenuContent onShow={show} />
    </Overlay>
  );
}

function MenuContent({ onShow }: { onShow: (slug: string) => void }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        const split = SplitText.create("[data-name]", { type: "lines", mask: "lines", aria: "none" });
        gsap.from(split.lines, { yPercent: 115, duration: 0.9, ease: "neve", stagger: 0.045, delay: 0.35, onComplete: () => split.revert() });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  const previewProps = (slug: string) => ({ onPointerEnter: () => onShow(slug), onFocus: () => onShow(slug) });

  return (
    <div ref={root} className={styles.content}>
      <ul className={styles.main}>
        {mainResorts.map((resort) => (
          <li key={resort.slug}>
            <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.mainLink} {...previewProps(resort.slug)}>
              <span className={cx("display", styles.name)}>
                <span className={styles.nameInner} data-name>
                  {resort.short}
                </span>
              </span>
              <span className={styles.meta}>{describe(resort)}</span>
            </TransitionLink>
          </li>
        ))}
      </ul>
      <h2 className={cx("display", styles.heading)}>Deviazioni</h2>
      <div className={styles.groups}>
        {detourGroups.map((group) => (
          <section key={group.province} aria-label={`Provincia di ${group.name}`}>
            <h3 className={styles.province}>{group.name}</h3>
            <ul>
              {group.resorts.map(({ slug, name }) => (
                <li key={slug}>
                  <TransitionLink href={`/comprensori/${slug}`} className={styles.detour} {...previewProps(slug)}>
                    {name}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className={styles.foot}>
        <TransitionLink href="/dove-scio">Dove scio oggi?</TransitionLink>
        <TransitionLink href="/comprensori">Confronta neve e prezzi</TransitionLink>
        {TOOLS.map(({ href, name }) => <TransitionLink key={href} href={href}>{name}</TransitionLink>)}
        <TransitionLink href="/crediti">Fonti e crediti</TransitionLink>
        <TransitionLink href="/privacy">Privacy</TransitionLink>
        <TransitionLink href="/note-legali">Note legali</TransitionLink>
      </div>
    </div>
  );
}
