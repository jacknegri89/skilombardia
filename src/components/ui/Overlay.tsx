"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap, MOTION_OK, MOTION_REDUCED, useGSAP } from "@/lib/gsap";
import { cx } from "./cx";
import styles from "./Overlay.module.css";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  label: string;
  /** Classe del pannello: porta il colore di fondo. */
  className?: string;
  /** Livello fisso dietro al contenuto che scorre. */
  backdrop?: ReactNode;
  children: ReactNode;
}

const FOCUSABLE = "a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])";

function getFocusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => element.getClientRects().length > 0);
}

/** Pannello a tutto schermo: cala dall'alto, trattiene il focus e lo restituisce alla chiusura. */
export function Overlay({ open, onClose, label, className, backdrop, children }: OverlayProps) {
  const [present, setPresent] = useState(open);
  const root = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);

  if (open && !present) {
    setPresent(true);
  }

  // Prima di qualunque altro effetto: appena la pagina sotto diventa inerte il browser perde il focus.
  useLayoutEffect(() => {
    if (open) {
      opener.current = document.activeElement;
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      const previous = opener.current;
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useGSAP(
    () => {
      if (!present || !root.current || !panel.current) {
        return;
      }
      const shell = root.current;
      const inner = panel.current;
      const media = gsap.matchMedia();
      const finish = () => {
        if (!open) {
          setPresent(false);
        }
      };
      media.add(MOTION_OK, () => {
        // Contenitore e contenuto si muovono in verso opposto: l'effetto è una tenda, senza clip-path.
        const timeline = gsap.timeline({ onComplete: finish, defaults: { duration: 0.75, ease: "valanga" } });
        if (open) {
          timeline.fromTo(shell, { yPercent: -100 }, { yPercent: 0 }, 0).fromTo(inner, { yPercent: 100 }, { yPercent: 0 }, 0);
          return;
        }
        timeline.timeScale(1.35).to(shell, { yPercent: -100 }, 0).to(inner, { yPercent: 100 }, 0);
      });
      media.add(MOTION_REDUCED, () => {
        gsap.fromTo(shell, { opacity: Number(!open) }, { opacity: Number(open), duration: 0.2, ease: "none", onComplete: finish });
      });
    },
    { dependencies: [open, present], revertOnUpdate: true },
  );

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key !== "Tab" || !root.current) {
      return;
    }
    const items = getFocusable(root.current);
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [open]);

  if (!present) {
    return null;
  }

  return (
    // Attributo open e non showModal(): il livello superiore del browser coprirebbe la transizione di neve.
    <dialog ref={root} open className={styles.overlay} aria-modal="true" aria-label={label} inert={!open}>
      <button ref={closeButton} type="button" className={styles.close} onClick={onClose} aria-label="Chiudi">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <path d="M4 4l16 16M20 4L4 20" />
        </svg>
      </button>
      <div ref={panel} className={cx(styles.panel, className)} data-lenis-prevent>
        {backdrop}
        {children}
      </div>
    </dialog>
  );
}
