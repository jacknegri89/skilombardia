"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import type { LayoutName } from "./assign";

type Scene = (root: HTMLElement) => void;

function all(root: HTMLElement, name: string): HTMLElement[] {
  return gsap.utils.toArray<HTMLElement>(`[data-m=${name}]`, root);
}

function onEnter(trigger: Element, start = "top 82%") {
  return { trigger, start, once: true };
}

/** Un movimento proprio per ogni impaginato: niente dissolvenze uguali per tutti. */
const SCENES: Record<Exclude<LayoutName, "vetta">, Scene> = {
  // Il foglio passa sotto i rulli: un inchiostro alla volta, da un lato all'altro.
  poster: (root) => {
    gsap.timeline({ defaults: { ease: "neve", duration: 1.1 } })
      .from(all(root, "sheet"), { yPercent: 12, rotation: -3.5, autoAlpha: 0 })
      .from(all(root, "sun"), { yPercent: 140, duration: 1.8 }, 0.25)
      .from(all(root, "band"), { xPercent: -101, stagger: 0.12 }, 0.35)
      .from(all(root, "ink"), { y: 40, autoAlpha: 0, stagger: 0.09 }, 0.55);
    for (const print of all(root, "print")) {
      gsap.from(print, { clipPath: "inset(0 100% 0 0)", duration: 1, ease: "valanga", scrollTrigger: onEnter(print) });
    }
    for (const block of all(root, "block")) {
      gsap.from(block, { yPercent: 30, ease: "none", scrollTrigger: { trigger: block, start: "top bottom", end: "top 45%", scrub: 0.4 } });
    }
  },
  // La pagina si compone riga per riga, come in tipografia.
  giornale: (root) => {
    for (const title of all(root, "headline")) {
      const split = SplitText.create(title, { type: "lines", mask: "lines" });
      gsap.from(split.lines, { yPercent: 105, duration: 0.9, stagger: 0.08, ease: "neve", scrollTrigger: onEnter(title, "top 90%") });
    }
    for (const rule of all(root, "rule")) {
      gsap.from(rule, { scaleX: 0, transformOrigin: "left", duration: 1.2, ease: "valanga", scrollTrigger: onEnter(rule, "top 94%") });
    }
    for (const photo of all(root, "halftone")) {
      gsap.from(photo, { clipPath: "inset(100% 0 0 0)", duration: 1.3, ease: "valanga", scrollTrigger: onEnter(photo) });
    }
  },
  // La carta resta ferma, i fogli di rilievo le scorrono accanto.
  topografia: (root) => {
    for (const sheet of all(root, "survey")) {
      gsap.from(sheet, { x: 60, autoAlpha: 0, duration: 0.8, ease: "neve", scrollTrigger: onEnter(sheet, "top 88%") });
    }
    for (const line of all(root, "leader")) {
      gsap.from(line, { scaleX: 0, transformOrigin: "left", ease: "none", scrollTrigger: { trigger: line, start: "top 92%", end: "top 55%", scrub: 0.3 } });
    }
  },
  // Le cartoline cadono sul tavolo una dopo l'altra.
  cartolina: (root) => {
    gsap.from(all(root, "greeting"), { y: -180, rotation: 14, autoAlpha: 0, duration: 1.1, ease: "power3.out" });
    gsap.from(all(root, "letter"), { yPercent: 60, scale: 0.7, autoAlpha: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.05, delay: 0.45 });
    gsap.from(all(root, "stamp"), { scale: 2.6, rotation: -30, autoAlpha: 0, duration: 0.45, ease: "power4.in", delay: 1.15 });
    const cards = all(root, "card");
    cards.forEach((card, i) => {
      let side = 1;
      if (i % 2 === 0) {
        side = -1;
      }
      gsap.from(card, { x: 160 * side, y: 90, rotation: 22 * side, autoAlpha: 0, duration: 0.95, ease: "power3.out", scrollTrigger: onEnter(card, "top 88%") });
    });
  },
  // Cancelletto, partenza: tutto entra di taglio e i numeri corrono.
  gara: (root) => {
    for (const row of all(root, "gate")) {
      gsap.from(row, { xPercent: -8, autoAlpha: 0, skewX: -14, duration: 0.6, ease: "power4.out", scrollTrigger: onEnter(row, "top 90%") });
    }
    for (const digits of all(root, "digits")) {
      const target = Number(digits.dataset.value);
      const decimals = Number(digits.dataset.decimals ?? 0);
      const format = new Intl.NumberFormat("it-IT", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: "always" });
      const state = { value: 0 };
      gsap.to(state, {
        value: target,
        duration: 1.3,
        ease: "power3.out",
        scrollTrigger: onEnter(digits, "top 92%"),
        onUpdate: () => {
          digits.textContent = format.format(state.value);
        },
      });
    }
    for (const strip of all(root, "strip")) {
      gsap.fromTo(strip, { xPercent: 0 }, { xPercent: -35, ease: "none", scrollTrigger: { trigger: strip, start: "top bottom", end: "bottom top", scrub: 0.3 } });
    }
  },
};

export function PageMotion({ layout, className, children }: { layout: Exclude<LayoutName, "vetta">; className?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        if (root.current) {
          SCENES[layout](root.current);
          ScrollTrigger.refresh();
        }
      });
    },
    { scope: root },
  );
  return <div ref={root} className={className}>{children}</div>;
}
