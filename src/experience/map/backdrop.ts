import { Color } from "three";

const HAZE = new Color("#b4cad6");
const DEEP = new Color("#0c1f29");

/** Colore di sfondo condiviso: foschia alpina ad altezza d'occhio, blu notte visto dall'alto. */
export const backdrop = {
  uniform: { value: DEEP.clone() },
  update(pitch: number) {
    const amount = Math.min(Math.max((pitch - 0.3) / 0.45, 0), 1);
    this.uniform.value.lerpColors(HAZE, DEEP, amount * amount * (3 - 2 * amount));
  },
};
