"use client";

import { useRef } from "react";
import { TransitionLink } from "@/components/shell/TransitionLink";
import { cx } from "@/components/ui/cx";
import { Overlay } from "@/components/ui/Overlay";
import { resorts } from "@/data/resorts";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useExperience, usePreferences } from "@/store/experience";
import styles from "./CollectionOverlay.module.css";
import { Pin } from "./Pin";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const MAX_TILT = 26;
/** Distanza in pixel alla quale l'inclinazione è massima. */
const TILT_REACH = 420;

function helpText(count: number): string {
  if (count === 0) {
    return "Apri un comprensorio e scorri fino in fondo alla pagina: la sua spilla finisce qui.";
  }
  if (count === resorts.length) {
    return "Le hai tutte. Le spille restano salvate in questo browser.";
  }
  return "Ogni spilla porta il profilo vero della discesa e la quota massima. Restano salvate in questo browser.";
}

function pinState(collected: boolean): string {
  if (collected) {
    return "spilla raccolta";
  }
  return "spilla da raccogliere";
}

export function CollectionOverlay() {
  const open = useExperience((state) => state.collectionOpen);
  const setCollectionOpen = useExperience((state) => state.setCollectionOpen);
  return (
    <Overlay open={open} onClose={() => setCollectionOpen(false)} label="Collezione di spille" className={styles.panel}>
      <Board />
    </Overlay>
  );
}

function Board() {
  const root = useRef<HTMLDivElement>(null);
  const collected = usePreferences((state) => state.collected);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        gsap.from("[data-tilt]", { scale: 0.5, opacity: 0, duration: 0.6, ease: "neve", stagger: 0.018, delay: 0.4 });
      });
      media.add(`${MOTION_OK} and ${FINE_POINTER}`, () => {
        const board = root.current;
        if (!board) {
          return;
        }
        const pins = gsap.utils.toArray<HTMLElement>("[data-tilt]").map((element) => ({
          // Il contenitore non ruota: il suo riquadro resta una misura affidabile.
          anchor: element.parentElement ?? element,
          rotateX: gsap.quickTo(element, "rotationX", { duration: 0.7, ease: "power2.out" }),
          rotateY: gsap.quickTo(element, "rotationY", { duration: 0.7, ease: "power2.out" }),
        }));
        const limit = gsap.utils.clamp(-MAX_TILT, MAX_TILT);
        const onMove = (event: PointerEvent) => {
          const boxes = pins.map(({ anchor }) => anchor.getBoundingClientRect());
          pins.forEach((pin, index) => {
            const box = boxes[index];
            if (!box) {
              return;
            }
            pin.rotateY(limit(((event.clientX - box.left - box.width / 2) / TILT_REACH) * MAX_TILT));
            pin.rotateX(limit(((box.top + box.height / 2 - event.clientY) / TILT_REACH) * MAX_TILT));
          });
        };
        board.addEventListener("pointermove", onMove, { passive: true });
        return () => board.removeEventListener("pointermove", onMove);
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={styles.content}>
      <div className={styles.head}>
        <h2 className={cx("display", styles.title)}>Le tue spille</h2>
        <p className={cx("display", styles.count)}>
          <span aria-hidden="true">
            {collected.length}/{resorts.length}
          </span>
          <span className="sr-only">
            {collected.length} su {resorts.length}
          </span>
        </p>
        <p className={styles.help}>{helpText(collected.length)}</p>
      </div>
      <ul className={styles.board}>
        {resorts.map((resort) => {
          const owned = collected.includes(resort.slug);
          return (
            <li key={resort.slug}>
              <TransitionLink href={`/comprensori/${resort.slug}`} className={styles.link} aria-label={`${resort.short}, ${pinState(owned)}`}>
                <span className={styles.tilt} data-tilt>
                  <Pin resort={resort} collected={owned} />
                </span>
                <span className={styles.caption}>{resort.short}</span>
              </TransitionLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
