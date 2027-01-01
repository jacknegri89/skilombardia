"use client";

import "lenis/dist/lenis.css";
import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

let instance: Lenis | null = null;

/** Porta la pagina in cima senza animazione, con o senza Lenis. */
export function scrollToTop(): void {
  window.scrollTo(0, 0);
  instance?.scrollTo(0, { immediate: true, force: true });
}

/** Lenis segue il ticker di GSAP, così ScrollTrigger e scorrimento leggono lo stesso fotogramma. */
export function useSmoothScroll(enabled: boolean, paused: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const lenis = new Lenis({ autoRaf: false, anchors: true });
    instance = lenis;
    const update = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(update);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      instance = null;
    };
  }, [enabled]);

  useEffect(() => {
    if (!paused) {
      return;
    }
    const root = document.documentElement;
    const previous = root.style.overflow;
    instance?.stop();
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
      instance?.start();
    };
  }, [paused, enabled]);
}
