"use client";

import { useEffect, type RefObject } from "react";
import { useExperience } from "@/store/experience";
import { FOV, type Rig } from "./rig";

const KEY_STEP = 26;
const KEYS: Record<string, [x: number, z: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function canMove(rig: Rig): boolean {
  const { phase, menuOpen, collectionOpen } = useExperience.getState();
  return phase === "map" && !menuOpen && !collectionOpen && !rig.locked;
}

/** Chi prende in mano la mappa esce dal giro guidato; il tremolio di un tocco non conta. */
function endTour(moved: number) {
  const { tour, setTour } = useExperience.getState();
  if (tour !== null && moved > 2) {
    setTour(null);
  }
}

/** Trascinamento con inerzia, zoom con rotella o due dita, frecce da tastiera. */
export function useMapGestures(ref: RefObject<HTMLElement | null>, rig: Rig) {
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const pointers = new Map<number, { x: number; y: number }>();
    let lastTime = 0;
    let pinch = 0;

    const unitsPerPixel = () => (2 * rig.distance * Math.tan((FOV * Math.PI) / 360)) / element.clientHeight;
    /** Da destra e basso dello schermo agli assi della mappa, che in un comprensorio è ruotata. */
    const turn = (right: number, down: number): [number, number] => [
      right * Math.cos(rig.yaw) + down * Math.sin(rig.yaw),
      down * Math.cos(rig.yaw) - right * Math.sin(rig.yaw),
    ];
    const spread = () => {
      const [a, b] = [...pointers.values()];
      if (!a || !b) {
        return 0;
      }
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onDown = (event: PointerEvent) => {
      if (!canMove(rig) || event.button !== 0) {
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      rig.dragging = true;
      rig.velocity.x = 0;
      rig.velocity.z = 0;
      lastTime = event.timeStamp;
      pinch = spread();
      element.dataset.dragging = "true";
    };
    const onMove = (event: PointerEvent) => {
      const last = pointers.get(event.pointerId);
      if (!last || !canMove(rig)) {
        return;
      }
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      endTour(Math.hypot(dx, dy));
      rig.handled = true;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size > 1) {
        const next = spread();
        if (pinch > 0 && next > 0) {
          rig.distance *= pinch / next;
        }
        pinch = next;
        return;
      }
      const scale = unitsPerPixel();
      const [moveX, moveZ] = turn(-dx * scale, (-dy * scale) / Math.sin(rig.pitch));
      rig.focus.x += moveX;
      rig.focus.z += moveZ;
      const seconds = Math.max((event.timeStamp - lastTime) / 1000, 0.008);
      lastTime = event.timeStamp;
      rig.velocity.x = rig.velocity.x * 0.6 + (moveX / seconds) * 0.4;
      rig.velocity.z = rig.velocity.z * 0.6 + (moveZ / seconds) * 0.4;
    };
    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size > 0) {
        return;
      }
      rig.dragging = false;
      delete element.dataset.dragging;
      // Mano ferma prima del rilascio: niente lancio.
      if (event.timeStamp - lastTime > 90) {
        rig.velocity.x = 0;
        rig.velocity.z = 0;
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (!canMove(rig)) {
        return;
      }
      event.preventDefault();
      rig.handled = true;
      rig.distance *= Math.exp(event.deltaY * 0.0009);
    };
    const onKey = (event: KeyboardEvent) => {
      const step = KEYS[event.key];
      if (!step || event.target !== element || !canMove(rig)) {
        return;
      }
      event.preventDefault();
      endTour(Infinity);
      rig.handled = true;
      const [x, z] = turn(step[0] * KEY_STEP, step[1] * KEY_STEP);
      rig.velocity.x = x;
      rig.velocity.z = z;
    };

    element.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("keydown", onKey);
    return () => {
      element.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("keydown", onKey);
    };
  }, [ref, rig]);
}
