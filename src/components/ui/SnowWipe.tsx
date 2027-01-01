"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { gsap } from "@/lib/gsap";
import styles from "./SnowWipe.module.css";
import { createSnowWipeRenderer, type SnowWipeRenderer, type WipeMode } from "./snowWipeRenderer";
import { prefersReducedMotion } from "./useMediaQuery";

export interface SnowWipeHandle {
  /** La neve sale dal basso e copre lo schermo. */
  cover: () => Promise<void>;
  /** La neve si strappa verso l'alto e scopre la pagina. */
  reveal: () => Promise<void>;
}

interface SnowWipeProps {
  ref: Ref<SnowWipeHandle>;
}

const DURATION: Record<WipeMode, number> = { cover: 0.95, reveal: 1.15 };
const FADE_DURATION = 0.3;

export function SnowWipe({ ref }: SnowWipeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plain = useRef<HTMLDivElement>(null);
  const renderer = useRef<SnowWipeRenderer | null>(null);
  /** Annulla il movimento in corso e scioglie la sua promessa. */
  const settle = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      settle.current?.();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => {
    function getRenderer(): SnowWipeRenderer | null {
      if (prefersReducedMotion() || !canvas.current) {
        return null;
      }
      if (!renderer.current) {
        renderer.current = createSnowWipeRenderer(canvas.current);
      }
      if (renderer.current?.isLost()) {
        return null;
      }
      return renderer.current;
    }

    function run(mode: WipeMode): Promise<void> {
      settle.current?.();
      const element = root.current;
      const fallback = plain.current;
      if (!element || !fallback) {
        return Promise.resolve();
      }
      element.classList.add(styles.active ?? "");
      const snow = getRenderer();
      let animate: (done: () => void) => gsap.core.Tween;
      if (snow) {
        const state = { progress: 0 };
        snow.resize();
        snow.draw(mode, 0);
        gsap.set(fallback, { opacity: 0 });
        animate = (onComplete) =>
          gsap.to(state, {
            progress: 1,
            duration: DURATION[mode],
            ease: "sine.inOut",
            onUpdate: () => {
              snow.resize();
              snow.draw(mode, state.progress);
            },
            onComplete,
          });
      } else {
        const covered = Number(mode === "cover");
        animate = (onComplete) =>
          gsap.fromTo(fallback, { opacity: 1 - covered }, { opacity: covered, duration: FADE_DURATION, ease: "none", onComplete });
      }
      return new Promise((resolve) => {
        const finish = () => {
          settle.current = null;
          if (mode === "reveal") {
            element.classList.remove(styles.active ?? "");
          }
          resolve();
        };
        const tween = animate(finish);
        settle.current = () => {
          tween.kill();
          finish();
        };
      });
    }

    return { cover: () => run("cover"), reveal: () => run("reveal") };
  }, []);

  return (
    <div ref={root} className={styles.wipe} aria-hidden="true">
      <canvas ref={canvas} className={styles.canvas} />
      <div ref={plain} className={styles.plain} />
    </div>
  );
}
