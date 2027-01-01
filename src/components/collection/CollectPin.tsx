"use client";

import { useRef } from "react";
import { cx } from "@/components/ui/cx";
import { resorts } from "@/data/resorts";
import type { Resort } from "@/data/types";
import { gsap, MOTION_REDUCED, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./CollectPin.module.css";
import { Pin } from "./Pin";

function titleFor(collected: boolean): string {
  if (collected) {
    return "Spilla raccolta";
  }
  return "Una spilla per te";
}

function countText(count: number): string {
  if (count === 0) {
    return `Nessuna spilla su ${resorts.length}, per ora.`;
  }
  if (count === 1) {
    return `È la prima: ne mancano ${resorts.length - 1}.`;
  }
  if (count === resorts.length) {
    return `Le hai tutte: ${count} su ${resorts.length}.`;
  }
  return `Ne hai ${count} su ${resorts.length}.`;
}

/** Le spille salvate arrivano da localStorage dopo il mount: raccoglierne una prima la perderebbe. */
function whenHydrated(run: () => void): () => void {
  if (usePreferences.persist.hasHydrated()) {
    run();
    return () => undefined;
  }
  return usePreferences.persist.onFinishHydration(run);
}

export function CollectPin({ resort }: { resort: Resort }) {
  const root = useRef<HTMLElement>(null);
  const coin = useRef<HTMLDivElement>(null);
  const shock = useRef<HTMLDivElement>(null);
  const collected = usePreferences((state) => state.collected);
  const setCollectionOpen = useExperience((state) => state.setCollectionOpen);
  const owned = collected.includes(resort.slug);

  useGSAP(
    (_context, contextSafe) => {
      if (!contextSafe) {
        return;
      }
      let cancelHydration: (() => void) | undefined;
      const stamp = contextSafe(() => {
        const { collected: saved, collect } = usePreferences.getState();
        if (saved.includes(resort.slug)) {
          return;
        }
        if (window.matchMedia(MOTION_REDUCED).matches) {
          collect(resort.slug);
          return;
        }
        gsap
          .timeline()
          .to(coin.current, { scale: 1.22, y: -46, duration: 0.45, ease: "power2.out" })
          .to(coin.current, { rotationY: 540, duration: 0.95, ease: "power2.inOut" }, 0.1)
          .to(coin.current, { scale: 1, y: 0, duration: 0.22, ease: "power4.in" }, 0.95)
          .call(() => {
            collect(resort.slug);
          })
          .fromTo(shock.current, { scale: 0.98, opacity: 0.9 }, { scale: 1.45, opacity: 0, duration: 0.7, ease: "neve", immediateRender: false })
          .fromTo("[data-copy]", { scale: 0.96 }, { scale: 1, duration: 0.5, ease: "neve", transformOrigin: "left center", immediateRender: false }, "<");
      });
      ScrollTrigger.create({
        trigger: coin.current,
        start: "center 80%",
        once: true,
        onEnter: () => {
          cancelHydration = whenHydrated(stamp);
        },
      });
      return () => cancelHydration?.();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.block} aria-label="Spilla del comprensorio">
      <div className={styles.stage}>
        <div ref={shock} className={styles.shock} aria-hidden="true" />
        <div ref={coin} className={cx(styles.coin, owned && styles.done)}>
          <div className={styles.face}>
            <Pin resort={resort} collected={false} />
          </div>
          <div className={cx(styles.face, styles.front)}>
            <Pin resort={resort} collected />
          </div>
        </div>
      </div>
      <div data-copy>
        <h2 className={cx("display", styles.title)}>{titleFor(owned)}</h2>
        <p className={styles.count} aria-live="polite">
          {countText(collected.length)}
        </p>
        <button type="button" className={styles.open} onClick={() => setCollectionOpen(true)}>
          Apri la collezione
        </button>
      </div>
    </section>
  );
}
