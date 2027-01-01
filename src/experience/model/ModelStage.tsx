"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type RefObject } from "react";
import { cx } from "@/components/ui/cx";
import { useReducedMotion } from "@/components/ui/useMediaQuery";
import { getModel } from "@/data/satellite";
import { formatDate } from "@/lib/format";
import { useMeteo } from "@/store/meteo";
import type { ModelControls, View } from "./ModelScene";
import styles from "./ModelStage.module.css";
import type { Inks, Look } from "./mountainMaterial";

const ModelCanvas = dynamic(() => import("./ModelCanvas"), { ssr: false });

let webgl: boolean | undefined;

function hasWebgl(): boolean {
  if (webgl === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
}

const neverChanges = () => () => {};

/** Vero quando l'elemento è entro il margine indicato dallo schermo. */
function useNear(ref: RefObject<HTMLElement | null>, margin: string): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setNear(entry?.isIntersecting ?? false), { rootMargin: margin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, margin]);
  return near;
}

const TURN = Math.PI / 5;
const DRAG_YAW = 0.006;
const DRAG_PITCH = 0.004;
const PITCH = { min: 0.14, max: 1.25 };

interface ModelStageProps {
  slug: string;
  name: string;
  view?: View;
  look?: Look;
  inks: Inks;
  /** Riferimento condiviso con chi fa scorrere il volo. */
  controls?: RefObject<ModelControls>;
  readout?: RefObject<HTMLElement | null>;
  pitch?: number;
  className?: string;
}

export function createControls(pitch = 0.5): ModelControls {
  return { yaw: 0.5, pitch, split: 1, progress: 0, shake: 0, dragging: false };
}

/** Plastico 3D del comprensorio: si carica avvicinandosi e si ferma fuori dallo schermo. */
export function ModelStage({ slug, name, view = "orbita", look = "satellite", inks, controls: shared, readout, pitch = 0.5, className }: ModelStageProps) {
  const root = useRef<HTMLDivElement>(null);
  const own = useRef<ModelControls>(createControls(pitch));
  const controls = shared ?? own;
  const still = useReducedMotion();
  const supported = useSyncExternalStore(neverChanges, hasWebgl, () => true);
  const near = useNear(root, "60% 0px");
  const visible = useNear(root, "0px");
  const [ready, setReady] = useState(false);
  const last = useRef({ x: 0, y: 0 });
  const loadMeteo = useMeteo((state) => state.load);
  const model = getModel(slug);
  const interactive = view !== "volo";
  const mounted = near && supported;

  if (!mounted && ready) {
    setReady(false);
  }

  useEffect(() => {
    if (near) {
      void loadMeteo();
    }
  }, [near, loadMeteo]);

  const onPointerDown = (event: PointerEvent) => {
    controls.current.dragging = true;
    last.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    const state = controls.current;
    if (!state.dragging) {
      return;
    }
    state.yaw -= (event.clientX - last.current.x) * DRAG_YAW;
    // Col dito il gesto verticale resta quello di scorrere la pagina.
    if (event.pointerType === "mouse") {
      state.pitch = Math.min(PITCH.max, Math.max(PITCH.min, state.pitch + (event.clientY - last.current.y) * DRAG_PITCH));
    }
    last.current = { x: event.clientX, y: event.clientY };
  };
  const release = () => {
    controls.current.dragging = false;
  };
  const turn = (direction: 1 | -1) => {
    controls.current.yaw += TURN * direction;
  };

  let handlers = {};
  if (interactive) {
    handlers = { onPointerDown, onPointerMove, onPointerUp: release, onPointerCancel: release };
  }

  return (
    <div ref={root} className={cx(styles.stage, className)} data-view={view} data-ready={ready}>
      {!mounted && !supported && <Image src={model.now.src} alt={`${name} visto dal satellite il ${formatDate(model.now.date)}`} fill sizes="100vw" className={styles.fallback} />}
      <div className={styles.canvas} data-interactive={interactive} {...handlers}>
        {mounted && <ModelCanvas slug={slug} view={view} look={look} inks={inks} controls={controls} readout={readout} still={still} running={visible} onReady={() => setReady(true)} />}
      </div>
      {interactive && supported && (
        <div className={styles.tools}>
          <button type="button" onClick={() => turn(-1)} aria-label={`Gira il modello di ${name} verso sinistra`}>↺</button>
          <button type="button" onClick={() => turn(1)} aria-label={`Gira il modello di ${name} verso destra`}>↻</button>
          {view === "sfera" && (
            <button type="button" className={styles.shake} onClick={() => { controls.current.shake = 1; }}>
              Agita la palla
            </button>
          )}
        </div>
      )}
      {look === "satellite" && view === "orbita" && supported && <SnowSlider controls={controls} before={model.before.date} now={model.now.date} />}
    </div>
  );
}

/** Scopre la fotografia di novembre: i boschi e i prati che oggi sono sotto la neve. */
function SnowSlider({ controls, before, now }: { controls: RefObject<ModelControls>; before: string; now: string }) {
  const [value, setValue] = useState(100);
  return (
    <label className={styles.slider}>
      <span className={styles.dates}>
        <span>{formatDate(before)}</span>
        <span>{formatDate(now)}</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        aria-label="Confronta la neve fra le due date"
        aria-valuetext={`${value}% della fotografia del ${formatDate(now)}`}
        onChange={(event) => {
          const next = Number(event.target.value);
          setValue(next);
          controls.current.split = next / 100;
        }}
      />
    </label>
  );
}
